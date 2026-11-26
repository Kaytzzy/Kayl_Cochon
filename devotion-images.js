(function () {
    const bucket = 'devotion-images';
    const maxFileSize = 5 * 1024 * 1024;
    const extensionsByType = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp'
    };

    function validate(file) {
        if (!file) return '';
        if (!extensionsByType[file.type]) {
            return 'Choose a JPEG, PNG, or WebP image.';
        }
        if (file.size > maxFileSize) {
            return 'The image must be 5 MB or smaller.';
        }
        return '';
    }

    async function upload(client, userId, file) {
        const validationMessage = validate(file);
        if (validationMessage) {
            return { path: null, error: new Error(validationMessage) };
        }

        const extension = extensionsByType[file.type];
        const randomId = window.crypto && typeof window.crypto.randomUUID === 'function'
            ? window.crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const path = `${userId}/${randomId}.${extension}`;
        const { error } = await client.storage.from(bucket).upload(path, file, {
            cacheControl: '3600',
            contentType: file.type,
            upsert: false
        });
        return { path: error ? null : path, error };
    }

    function publicUrl(client, path) {
        const { data } = client.storage.from(bucket).getPublicUrl(path);
        return data.publicUrl;
    }

    async function remove(client, path) {
        return client.storage.from(bucket).remove([path]);
    }

    function initializeImagePickers() {
        document.querySelectorAll('[data-devotion-image-input]').forEach(input => {
            const picker = input.closest('.devotion-image-upload');
            const preview = picker.querySelector('[data-devotion-image-preview]');
            const previewImage = preview.querySelector('[data-preview-image]');
            const previewName = preview.querySelector('[data-preview-name]');
            const uploadTitle = picker.querySelector('[data-upload-title]');
            let previewUrl = null;

            function clearPreview() {
                if (previewUrl) {
                    URL.revokeObjectURL(previewUrl);
                    previewUrl = null;
                }
                input.value = '';
                previewImage.removeAttribute('src');
                previewName.textContent = '';
                preview.hidden = true;
                uploadTitle.textContent = 'Choose a devotional image';
            }

            input.addEventListener('change', () => {
                const file = input.files[0];
                if (!file) {
                    clearPreview();
                    return;
                }
                if (previewUrl) URL.revokeObjectURL(previewUrl);
                previewUrl = URL.createObjectURL(file);
                previewImage.src = previewUrl;
                previewName.textContent = `${file.name} · ${(file.size / (1024 * 1024)).toFixed(2)} MB`;
                preview.hidden = false;
                uploadTitle.textContent = 'Change devotional image';
            });

            picker.querySelector('[data-remove-image]').addEventListener('click', () => {
                clearPreview();
                input.focus();
            });
            input.form.addEventListener('reset', () => window.setTimeout(clearPreview, 0));
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeImagePickers);
    } else {
        initializeImagePickers();
    }

    window.hogDevotionImages = { validate, upload, publicUrl, remove };
})();
