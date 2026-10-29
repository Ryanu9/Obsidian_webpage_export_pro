import { i18n } from "../translations/language";
import { EncryptedData } from "../utils/encryption-utils";

export const DOM_IDS = {
    PASSWORD_INPUT: 'page-password-input',
    UNLOCK_BUTTON: 'unlock-button',
    ERROR_MSG: 'password-error',
    CONTENT_CONTAINER: 'center-content'
};

export class LockScreen {
    public static generateLockScreenHtml(title?: string, description?: string): string {
        const t = i18n.settings.lockScreen;
        const displayTitle = title || t.title;
        const displayDescription = description || t.description;

        return `
<div class="password-lock" id="password-lock-container">
    <section class="password-lock__panel">
        <svg class="password-lock__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
        <h2 class="password-lock__title">${displayTitle}</h2>
        <p class="password-lock__description">${displayDescription}</p>
        
        <div class="password-lock__form">
            <input type="password" id="${DOM_IDS.PASSWORD_INPUT}" class="password-lock__input" placeholder="${t.inputPlaceholder}" autocomplete="new-password">
            <button type="button" id="${DOM_IDS.UNLOCK_BUTTON}" class="password-lock__submit">${t.unlock}</button>
            <div id="${DOM_IDS.ERROR_MSG}" class="password-lock__error" style="color:var(--text-error); display:none"></div>
        </div>
    </section>
</div>
`;
    }

    public static generateDecryptionScript(encryptedData: EncryptedData | EncryptedData[]): string {
        const t = i18n.settings.lockScreen;
        return `
// 注意：这段代码是在用户的浏览器中运行的
(function() {
    const encryptedData = ${JSON.stringify(encryptedData)}; 
    const encryptedPayloads = Array.isArray(encryptedData) ? encryptedData : [encryptedData];
    const DOM_IDS = ${JSON.stringify(DOM_IDS)};
    const translations = ${JSON.stringify(t)};
    
    function base64ToArrayBuffer(base64) {
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes.buffer;
    }
    
    async function decrypt(password, data) {
        const salt = base64ToArrayBuffer(data.salt);
        const iv = base64ToArrayBuffer(data.iv);
        const authTag = base64ToArrayBuffer(data.authTag);
        const encryptedContent = base64ToArrayBuffer(data.encrypted);
        
        const encryptedWithTag = new Uint8Array(encryptedContent.byteLength + authTag.byteLength);
        encryptedWithTag.set(new Uint8Array(encryptedContent), 0);
        encryptedWithTag.set(new Uint8Array(authTag), encryptedContent.byteLength);
        
        const passwordMaterial = await crypto.subtle.importKey(
            'raw', 
            new TextEncoder().encode(password), 
            { name: 'PBKDF2' }, 
            false, 
            ['deriveKey']
        );
        
        const key = await crypto.subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt: salt,
                iterations: 100000,
                hash: 'SHA-256'
            },
            passwordMaterial,
            { name: 'AES-GCM', length: 256 },
            false,
            ['decrypt']
        );
        
        const decryptedBuffer = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: iv, tagLength: 128 },
            key,
            encryptedWithTag
        );
        
        return new TextDecoder().decode(decryptedBuffer);
    }

    async function decryptAny(password) {
        let lastError = null;
        for (const data of encryptedPayloads) {
            try {
                return await decrypt(password, data);
            } catch (e) {
                lastError = e;
            }
        }
        throw lastError || new Error('Unable to decrypt content');
    }
    
    function hideTOC() {
        const outline = document.querySelector('#outline');
        if (outline) {
            outline.style.setProperty('display', 'none', 'important');
            outline.setAttribute('data-toc-hidden', 'true');
        }
    }

    // --- Session password pool helpers ---
    const POOL_KEY = '__encrypted_password_pool';
    function getPasswordPool() {
        try { return JSON.parse(sessionStorage.getItem(POOL_KEY) || '[]'); } catch { return []; }
    }
    function addToPool(pw) {
        const pool = getPasswordPool();
        if (!pool.includes(pw)) { pool.push(pw); sessionStorage.setItem(POOL_KEY, JSON.stringify(pool)); }
    }

    function nextFrame() {
        return new Promise(resolve => requestAnimationFrame(() => resolve()));
    }

    async function applyDecryptedContent(htmlContent, password) {
        if (window.__tocHideObserver) {
            window.__tocHideObserver.disconnect();
            delete window.__tocHideObserver;
        }

        const container = document.getElementById(DOM_IDS.CONTENT_CONTAINER);
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        container.innerHTML = tempDiv.innerHTML;
        
        Array.from(container.querySelectorAll('script')).forEach(oldScript => {
            const newScript = document.createElement('script');
            Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
            if (oldScript.src) newScript.src = oldScript.src;
            else newScript.textContent = oldScript.textContent;
            oldScript.parentNode.replaceChild(newScript, oldScript);
        });

        await nextFrame();
        
        addToPool(password);
        
        const outline = document.querySelector('#outline');
        if (outline) {
            outline.style.removeProperty('display');
            outline.removeAttribute('data-toc-hidden');
        }
        
        if (window.ObsidianSite && window.ObsidianSite.document) {
            window.ObsidianSite.document.documentEl = container.querySelector('.obsidian-document') || container;

            // 把大纲占位换成解密出的大纲；需在加载回调之前，目录高亮和移动端目录才能拿到真实标题。
            // 前端尚未初始化时（document 为空）跳过，由 onInit 自行替换。
            if (window.ObsidianSite.restoreEncryptedOutline) window.ObsidianSite.restoreEncryptedOutline();

            // 先执行文档类自身初始化，再触发全局加载回调；顺序与普通页面切换保持一致。
            await window.ObsidianSite.document.postLoadInit();

            // 触发全局加载回调，确保所有 feature (如 tags) 被正确初始化并显示
            window.ObsidianSite.triggerOnDocumentLoad(window.ObsidianSite.document);
        }

        // 发送解密成功事件
        document.dispatchEvent(new CustomEvent('contentDecrypted'));
    }

    async function attemptUnlock() {
        const inputEl = document.getElementById(DOM_IDS.PASSWORD_INPUT);
        const errorEl = document.getElementById(DOM_IDS.ERROR_MSG);
        const password = inputEl.value.trim();
        if (!password) { errorEl.textContent = translations.inputPlaceholder; errorEl.style.display = 'block'; return; }
        
        try {
            const htmlContent = await decryptAny(password);
            await applyDecryptedContent(htmlContent, password);
        } catch (e) {
            console.error(e);
            errorEl.textContent = translations.invalidPassword;
            errorEl.style.display = 'block';
            inputEl.value = '';
            inputEl.focus();
        }
    }

    async function autoTryPool() {
        const pool = getPasswordPool();
        for (const pw of pool) {
            try {
                const htmlContent = await decryptAny(pw);
                await applyDecryptedContent(htmlContent, pw);
                return true;
            } catch { /* wrong password, continue */ }
        }
        return false;
    }
    
    if (!document.getElementById('password-lock-style')) {
        const style = document.createElement('style');
        style.id = 'password-lock-style';
        style.textContent = \`
            #password-lock-container { width: 100%; height: 100%; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; padding: 2rem; padding-top: min(10vh, 5rem); text-align: center; overflow-y: auto; box-sizing: border-box; }
            .password-lock { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; width: 100%; padding: 0; text-align: center; box-sizing: border-box; flex-shrink: 0; }
            .password-lock__panel { background: rgba(30, 30, 30, 0.65); backdrop-filter: blur(24px) saturate(180%); -webkit-backdrop-filter: blur(24px) saturate(180%); padding: 2.5rem; border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.08); box-shadow: 0 16px 48px rgba(0, 0, 0, 0.3); max-width: 400px; width: 100%; box-sizing: border-box; margin: 0 auto; flex-shrink: 0; }
            .theme-light .password-lock__panel { background: rgba(255, 255, 255, 0.65); border-color: rgba(0, 0, 0, 0.08); box-shadow: 0 16px 48px rgba(0, 0, 0, 0.12); }
            .password-lock__icon { width: 48px; height: 48px; margin-bottom: 1rem; color: var(--text-normal); stroke: currentColor; fill: none; }
            .password-lock__title { margin: 0 0 0.5rem 0; font-size: 1.5rem; }
            .password-lock__description { color: var(--text-muted); margin-bottom: 1.5rem; font-size: 0.9rem; }
            .password-lock__form { display: flex; flex-direction: column; gap: 1rem; }
            .password-lock__input { padding: 0.8rem; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.1); background: rgba(255, 255, 255, 0.06); color: var(--text-normal); width: 100%; transition: border-color 0.15s ease, background 0.15s ease; }
            .password-lock__input:focus { border-color: var(--interactive-accent); background: rgba(255, 255, 255, 0.1); outline: none; }
            .theme-light .password-lock__input { border-color: rgba(0, 0, 0, 0.1); background: rgba(0, 0, 0, 0.04); }
            .theme-light .password-lock__input:focus { background: rgba(0, 0, 0, 0.06); }
            .password-lock__submit { padding: 0.8rem; border-radius: 8px; border: none; background: var(--interactive-accent); color: var(--text-on-accent); cursor: pointer; font-weight: bold; transition: opacity 0.2s, transform 0.1s; }
            .password-lock__submit:hover { opacity: 0.9; }
            .password-lock__submit:active { transform: scale(0.98); }
            .password-lock__error { font-size: 0.85rem; margin-top: 0.5rem; }
        \`;
        document.head.appendChild(style);
    }

    async function init() {
        const unlockBtn = document.getElementById(DOM_IDS.UNLOCK_BUTTON);
        if(unlockBtn) unlockBtn.addEventListener('click', attemptUnlock);
        const passInput = document.getElementById(DOM_IDS.PASSWORD_INPUT);
        if(passInput) passInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') attemptUnlock(); });
        
        hideTOC();

        if (window.__tocHideObserver) window.__tocHideObserver.disconnect();
        const observer = new MutationObserver(hideTOC);
        observer.observe(document.body, { childList: true, subtree: true });
        window.__tocHideObserver = observer;

        // Auto-try all passwords in the session pool
        const unlocked = await autoTryPool();
        if (!unlocked) {
            // Migrate: try old per-page localStorage password then clean it up
            const legacyKey = 'doc-password-' + window.location.pathname;
            const legacyPass = localStorage.getItem(legacyKey);
            if (legacyPass && passInput) {
                try {
                    const htmlContent = await decryptAny(legacyPass);
                    await applyDecryptedContent(htmlContent, legacyPass);
                    localStorage.removeItem(legacyKey);
                } catch { localStorage.removeItem(legacyKey); }
            }
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
`;
    }
}
