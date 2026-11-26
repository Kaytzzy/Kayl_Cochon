(function () {
    const eventImageBucket = 'church-event-images';
    const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    const maxImageBytes = 5 * 1024 * 1024;

    function formatDateTime(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return 'Date and time unavailable';
        return new Intl.DateTimeFormat(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit'
        }).format(date);
    }

    function setStatus(id, message) {
        const status = document.getElementById(id);
        if (status) status.textContent = message;
    }

    async function loadPublicAnnouncements(client) {
        const list = document.getElementById('public-announcements');
        if (!list) return;

        try {
            const { data: announcements, error } = await client
                .from('announcements')
                .select('id, title, content, created_at')
                .eq('published', true)
                .order('created_at', { ascending: false })
                .limit(6);
            if (error) {
                console.error('Unable to load public announcements:', error);
                setStatus('public-announcements-status', 'Announcements could not be loaded right now.');
                return;
            }

            const rows = announcements || [];
            list.replaceChildren();
            if (!rows.length) {
                setStatus('public-announcements-status', 'There are no announcements right now.');
                return;
            }
            setStatus('public-announcements-status', '');

            rows.forEach(announcement => {
                const card = document.createElement('article');
                card.className = 'public-content-card announcement-card';
                const heading = document.createElement('h3');
                heading.textContent = announcement.title;
                const date = document.createElement('time');
                date.className = 'public-content-date';
                date.dateTime = announcement.created_at;
                date.textContent = new Date(announcement.created_at).toLocaleDateString();
                const content = document.createElement('p');
                content.className = 'public-content-copy';
                content.textContent = announcement.content;
                card.append(heading, date, content);
                list.appendChild(card);
            });
        } catch (error) {
            console.error('Unable to load public announcements:', error);
            setStatus('public-announcements-status', 'Announcements could not be loaded right now.');
        }
    }

    async function loadPublicEvents(client) {
        const list = document.getElementById('public-upcoming-events');
        if (!list) return;

        try {
            const now = new Date().toISOString();
            const { data: events, error } = await client
                .from('church_events')
                .select('id, title, description, starts_at, ends_at, location, image_path')
                .eq('published', true)
                .or(`starts_at.gte.${now},ends_at.gte.${now}`)
                .order('starts_at', { ascending: true })
                .limit(4);
            if (error) {
                console.error('Unable to load upcoming church events:', error);
                setStatus('public-events-status', 'Upcoming events could not be loaded right now.');
                return;
            }

            const rows = events || [];
            list.replaceChildren();
            if (!rows.length) {
                setStatus('public-events-status', 'No upcoming events have been posted yet.');
                return;
            }
            setStatus('public-events-status', '');

            rows.forEach(event => {
                const card = document.createElement('article');
                card.className = 'public-content-card event-card';
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'event-card-button';
                button.setAttribute('aria-label', `View full details for ${event.title}`);

                const visual = document.createElement('div');
                visual.className = 'event-card-visual';
                const image = document.createElement('img');
                image.src = getEventImageUrl(client, event.image_path, event.title);
                image.alt = '';
                image.loading = 'lazy';
                visual.appendChild(image);

                const startsAt = new Date(event.starts_at);
                const badge = document.createElement('span');
                badge.className = 'event-date-badge';
                const month = document.createElement('span');
                month.textContent = startsAt.toLocaleDateString(undefined, { month: 'short' });
                const day = document.createElement('strong');
                day.textContent = startsAt.toLocaleDateString(undefined, { day: 'numeric' });
                badge.append(month, day);
                visual.appendChild(badge);

                const body = document.createElement('div');
                body.className = 'event-card-content';
                const heading = document.createElement('h3');
                heading.textContent = event.title;
                const date = document.createElement('time');
                date.className = 'public-content-date';
                date.dateTime = event.starts_at;
                date.textContent = event.ends_at
                    ? `${formatDateTime(event.starts_at)} – ${formatDateTime(event.ends_at)}`
                    : formatDateTime(event.starts_at);
                body.append(heading, date);
                if (event.location) {
                    const location = document.createElement('p');
                    location.className = 'event-card-location';
                    location.textContent = event.location;
                    body.appendChild(location);
                }
                if (event.description) {
                    const summary = document.createElement('p');
                    summary.className = 'event-card-summary';
                    summary.textContent = event.description;
                    body.appendChild(summary);
                }
                const callToAction = document.createElement('span');
                callToAction.className = 'event-card-cta';
                callToAction.append(
                    document.createTextNode('View full event'),
                    document.createTextNode(' →')
                );
                body.appendChild(callToAction);

                button.append(visual, body);
                button.addEventListener('click', () => showPublicEventDetails(client, event));
                card.appendChild(button);
                list.appendChild(card);
            });
        } catch (error) {
            console.error('Unable to load upcoming church events:', error);
            setStatus('public-events-status', 'Upcoming events could not be loaded right now.');
        }
    }

    function validateEventImage(file) {
        if (!file) return '';
        if (!allowedImageTypes.has(file.type)) return 'Choose a JPEG, PNG, or WebP image.';
        if (file.size > maxImageBytes) return 'Event images must be 5 MB or smaller.';
        return '';
    }

    async function uploadEventImage(client, userId, file) {
        const validationMessage = validateEventImage(file);
        if (validationMessage) return { path: null, error: { message: validationMessage } };

        const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
        const uniqueId = window.crypto && window.crypto.randomUUID
            ? window.crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const path = `${userId}/${uniqueId}.${extension}`;
        const { error } = await client.storage
            .from(eventImageBucket)
            .upload(path, file, { cacheControl: '3600', upsert: false });
        return { path: error ? null : path, error };
    }

    function getEventImageUrl(client, path, title) {
        if (path) return client.storage.from(eventImageBucket).getPublicUrl(path).data.publicUrl;

        const eventTitle = (title || '').toLowerCase();
        if (eventTitle.includes('protege') || eventTitle.includes('protégé') || eventTitle.includes('youth')) {
            return 'images/youth.jpg';
        }
        if (eventTitle.includes('prayer')) return 'images/prayer.jpg';
        if (eventTitle.includes('sunday') || eventTitle.includes('worship') || eventTitle.includes('celebration')) {
            return 'images/worship.jpg';
        }
        if (eventTitle.includes('simbang') || eventTitle.includes('gabi')) {
            return 'images/simbang-gabi-night.svg';
        }
        return 'images/building.jpg';
    }

    function showPublicEventDetails(client, event) {
        const dialog = document.getElementById('public-event-dialog');
        const image = document.getElementById('public-event-dialog-image');
        const date = document.getElementById('public-event-dialog-date');
        const location = document.getElementById('public-event-dialog-location');
        const description = document.getElementById('public-event-dialog-description');

        document.getElementById('public-event-dialog-title').textContent = event.title;
        date.dateTime = event.starts_at;
        date.textContent = event.ends_at
            ? `${formatDateTime(event.starts_at)} – ${formatDateTime(event.ends_at)}`
            : formatDateTime(event.starts_at);
        location.textContent = event.location || '';
        location.hidden = !event.location;
        description.textContent = event.description || '';
        description.hidden = !event.description;
        image.src = getEventImageUrl(client, event.image_path, event.title);
        image.alt = event.title;
        image.hidden = false;
        dialog.showModal();
    }

    async function removeEventImage(client, path) {
        if (!path) return { error: null };
        return client.storage.from(eventImageBucket).remove([path]);
    }

    async function loadPublicContent(client) {
        await Promise.all([
            loadPublicAnnouncements(client),
            loadPublicEvents(client)
        ]);
    }

    window.hogChurchContent = {
        formatDateTime,
        getEventImageUrl,
        loadPublicContent,
        removeEventImage,
        uploadEventImage,
        validateEventImage
    };
})();
