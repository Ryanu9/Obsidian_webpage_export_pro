/** 渲染笔记时记在外链图片上的实际尺寸（"宽x高"），写入 width、height 后移除 */
export const NATURAL_SIZE_ATTRIBUTE = "data-natural-size";

/**
 * 从图片文件头读取像素尺寸（PNG / JPEG / GIF / WebP / BMP），不需要解码整张图片。
 * 无法识别的格式（如 SVG）返回 undefined。
 *
 * 注意：不处理 JPEG 的 EXIF 方向信息，旋转过的照片宽高可能是反的；
 * 页面 CSS 为带宽高的图片设置了 height: auto，加载后浏览器会以图片自身比例为准。
 */
export function getImageSize(data: Buffer): { width: number, height: number } | undefined {
	if (data.length < 26) return undefined;

	// PNG: 签名后紧跟 IHDR 块，宽高为大端 uint32
	if (data.readUInt32BE(0) === 0x89504E47 && data.readUInt32BE(12) === 0x49484452) {
		return validSize(data.readUInt32BE(16), data.readUInt32BE(20));
	}

	// GIF: "GIF87a" / "GIF89a"，宽高为小端 uint16
	if (data.toString("ascii", 0, 3) === "GIF") {
		return validSize(data.readUInt16LE(6), data.readUInt16LE(8));
	}

	// BMP: "BM"，宽高为小端 int32（高度为负表示自上而下存储）
	if (data.toString("ascii", 0, 2) === "BM") {
		return validSize(Math.abs(data.readInt32LE(18)), Math.abs(data.readInt32LE(22)));
	}

	// WebP: "RIFF" .... "WEBP"
	if (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") {
		return getWebpSize(data);
	}

	// JPEG: 0xFFD8 开头，在 SOF 段里读取宽高
	if (data[0] === 0xFF && data[1] === 0xD8) {
		return getJpegSize(data);
	}

	return undefined;
}

function getWebpSize(data: Buffer): { width: number, height: number } | undefined {
	const chunk = data.toString("ascii", 12, 16);
	if (chunk === "VP8 " && data.length >= 30) {
		return validSize(data.readUInt16LE(26) & 0x3FFF, data.readUInt16LE(28) & 0x3FFF);
	}
	if (chunk === "VP8L" && data.length >= 25) {
		const b0 = data[21], b1 = data[22], b2 = data[23], b3 = data[24];
		return validSize(1 + (((b1 & 0x3F) << 8) | b0), 1 + (((b3 & 0x0F) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6)));
	}
	if (chunk === "VP8X" && data.length >= 30) {
		return validSize(1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3));
	}
	return undefined;
}

function getJpegSize(data: Buffer): { width: number, height: number } | undefined {
	let offset = 2;
	while (offset + 9 < data.length) {
		if (data[offset] !== 0xFF) return undefined;
		const marker = data[offset + 1];

		// 填充字节
		if (marker === 0xFF) {
			offset++;
			continue;
		}

		// SOF0–SOF15，排除 DHT(C4)、JPG(C8)、DAC(CC)
		if (marker >= 0xC0 && marker <= 0xCF && marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC) {
			return validSize(data.readUInt16BE(offset + 7), data.readUInt16BE(offset + 5));
		}

		offset += 2 + data.readUInt16BE(offset + 2);
	}
	return undefined;
}

function validSize(width: number, height: number): { width: number, height: number } | undefined {
	return width > 0 && height > 0 ? { width, height } : undefined;
}
