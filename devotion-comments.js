(function () {
    const table = 'devotion_comments';
    const maxLength = 2000;
    let nextPanelId = 0;

    function render(container, client, devotionId, comments, user, onLogin, message, isOpen = false, loadError = false, isAdmin = false) {
        const section = document.createElement('section');
        section.className = 'devotion-comments';

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'devotion-comments-toggle';
        toggle.setAttribute('aria-expanded', String(isOpen));

        const toggleIcon = document.createElement('i');
        toggleIcon.className = 'far fa-comment-dots';
        toggleIcon.setAttribute('aria-hidden', 'true');
        const toggleLabel = document.createElement('span');
        toggleLabel.textContent = 'Comments';
        const count = document.createElement('span');
        count.className = 'devotion-comments-count';
        count.textContent = loadError ? '!' : String(comments.length);
        const chevron = document.createElement('i');
        chevron.className = 'fas fa-chevron-down devotion-comments-chevron';
        chevron.setAttribute('aria-hidden', 'true');
        toggle.append(toggleIcon, toggleLabel, count, chevron);

        const panel = document.createElement('div');
        panel.className = 'devotion-comments-panel';
        panel.id = `devotion-comments-panel-${++nextPanelId}`;
        panel.hidden = !isOpen;
        toggle.setAttribute('aria-controls', panel.id);
        toggle.addEventListener('click', () => {
            panel.hidden = !panel.hidden;
            toggle.setAttribute('aria-expanded', String(!panel.hidden));
        });

        const list = document.createElement('div');
        list.className = 'devotion-comment-list';
        if (comments.length === 0 && !loadError) {
            const empty = document.createElement('p');
            empty.className = 'devotion-comments-empty';
            empty.textContent = 'No comments yet. Be the first to share an encouraging thought.';
            list.appendChild(empty);
        } else {
            comments.forEach(comment => {
                const item = document.createElement('article');
                item.className = 'devotion-comment';

                const meta = document.createElement('div');
                meta.className = 'devotion-comment-meta';
                const author = document.createElement('strong');
                author.textContent = comment.user_id ? 'Church member' : 'Guest';
                const date = document.createElement('time');
                date.dateTime = comment.created_at;
                date.textContent = new Date(comment.created_at).toLocaleString();
                meta.append(author, date);

                const content = document.createElement('p');
                content.textContent = comment.content;
                item.append(meta, content);
                const isOwner = user && comment.user_id === user.id;
                if (isOwner || isAdmin) {
                    const actions = document.createElement('div');
                    actions.className = 'devotion-comment-actions';

                    if (isOwner) {
                        const editButton = document.createElement('button');
                        editButton.type = 'button';
                        editButton.className = 'devotion-comment-edit';
                        editButton.textContent = 'Edit';
                        editButton.addEventListener('click', () => {
                            const editForm = document.createElement('form');
                            editForm.className = 'devotion-comment-edit-form';
                            const editLabel = document.createElement('label');
                            editLabel.className = 'devotion-comment-edit-label';
                            editLabel.textContent = 'Edit your comment';
                            const editInput = document.createElement('textarea');
                            editInput.maxLength = maxLength;
                            editInput.required = true;
                            editInput.rows = 2;
                            editInput.value = comment.content;
                            editLabel.appendChild(editInput);

                            const editActions = document.createElement('div');
                            editActions.className = 'devotion-comment-edit-actions';
                            const saveButton = document.createElement('button');
                            saveButton.type = 'submit';
                            saveButton.className = 'devotion-comment-submit';
                            saveButton.textContent = 'Save';
                            const cancelButton = document.createElement('button');
                            cancelButton.type = 'button';
                            cancelButton.className = 'devotion-comment-edit-cancel';
                            cancelButton.textContent = 'Cancel';
                            editActions.append(saveButton, cancelButton);
                            editForm.append(editLabel, editActions);
                            item.appendChild(editForm);
                            content.hidden = true;
                            actions.hidden = true;
                            editInput.focus();

                            cancelButton.addEventListener('click', () => {
                                editForm.remove();
                                content.hidden = false;
                                actions.hidden = false;
                            });
                            editForm.addEventListener('submit', async event => {
                                event.preventDefault();
                                const updatedContent = editInput.value.trim();
                                if (!updatedContent) {
                                    status.textContent = 'Write a comment before saving.';
                                    return;
                                }

                                saveButton.disabled = true;
                                status.textContent = 'Saving comment...';
                                try {
                                    const { data: updatedComment, error } = await client
                                        .from(table)
                                        .update({ content: updatedContent })
                                        .eq('id', comment.id)
                                        .eq('user_id', user.id)
                                        .select('id')
                                        .maybeSingle();
                                    if (error) {
                                        console.error('Unable to edit the devotion comment:', error);
                                        status.textContent = error.message;
                                        return;
                                    }
                                    if (!updatedComment) {
                                        status.textContent = 'This comment was not updated. It may already be gone or you may not have permission.';
                                        return;
                                    }
                                    await loadOne(container, client, devotionId, user, onLogin, 'Comment updated.', true, isAdmin);
                                } catch (error) {
                                    console.error('Unable to edit the devotion comment:', error);
                                    status.textContent = 'Could not edit this comment. Please try again.';
                                } finally {
                                    saveButton.disabled = false;
                                }
                            });
                        });
                        actions.appendChild(editButton);
                    }

                    const canDelete = isAdmin || isOwner;
                    if (canDelete) {
                        const removeButton = document.createElement('button');
                        removeButton.type = 'button';
                        removeButton.className = 'devotion-comment-delete';
                        removeButton.textContent = 'Delete';
                        removeButton.addEventListener('click', async () => {
                            if (!window.confirm('Delete this comment?')) return;

                            removeButton.disabled = true;
                            status.textContent = 'Deleting comment...';
                            try {
                                let query = client.from(table).delete().eq('id', comment.id);
                                if (!isAdmin) query = query.eq('user_id', user.id);
                                const { data: deletedComment, error } = await query.select('id').maybeSingle();
                                if (error) {
                                    console.error('Unable to delete the devotion comment:', error);
                                    status.textContent = error.message;
                                    return;
                                }
                                if (!deletedComment) {
                                    status.textContent = 'This comment was not deleted. It may already be gone or you may not have permission.';
                                    return;
                                }
                                await loadOne(container, client, devotionId, user, onLogin, 'Comment deleted.', true, isAdmin);
                            } catch (error) {
                                console.error('Unable to delete the devotion comment:', error);
                                status.textContent = 'Could not delete this comment. Please try again.';
                            } finally {
                                removeButton.disabled = false;
                            }
                        });
                        actions.appendChild(removeButton);
                    }
                    item.appendChild(actions);
                }
                list.appendChild(item);
            });
        }
        panel.appendChild(list);

        const status = document.createElement('p');
        status.className = 'devotion-comment-status';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        status.textContent = message || '';
        panel.appendChild(status);

        if (!user) {
            const prompt = document.createElement('p');
            prompt.className = 'devotion-comment-note';
            prompt.textContent = 'Posting as a guest. Comments are public and may be removed by an admin.';
            panel.appendChild(prompt);
        }

        const form = document.createElement('form');
        form.className = 'devotion-comment-form';

        const label = document.createElement('label');
        label.textContent = 'Join the conversation';
        const input = document.createElement('textarea');
        input.name = 'comment';
        input.maxLength = maxLength;
        input.rows = 2;
        input.required = true;
        input.placeholder = 'Share a thoughtful comment...';
        label.appendChild(input);

        const button = document.createElement('button');
        button.type = 'submit';
        button.className = 'devotion-comment-submit';
        button.textContent = 'Post comment';
        form.append(label, button);
        panel.appendChild(form);

        form.addEventListener('submit', async event => {
            event.preventDefault();
            const content = input.value.trim();
            if (!content) {
                status.textContent = 'Write a comment before posting.';
                return;
            }

            button.disabled = true;
            status.textContent = 'Posting comment...';
            try {
                const { error } = await client.from(table).insert({
                    devotion_id: devotionId,
                    user_id: user ? user.id : null,
                    content
                });
                if (error) {
                    console.error('Unable to post the devotion comment:', error);
                    status.textContent = error.message;
                    return;
                }
                await loadOne(container, client, devotionId, user, onLogin, 'Comment posted.', true, isAdmin);
            } catch (error) {
                console.error('Unable to post the devotion comment:', error);
                status.textContent = 'Could not post your comment. Please try again.';
            } finally {
                button.disabled = false;
            }
        });

        section.append(toggle, panel);
        container.replaceChildren(section);
    }

    async function loadOne(container, client, devotionId, user, onLogin, message, isOpen = false, isAdmin = false) {
        try {
            const { data: comments, error } = await client
                .from(table)
                .select('id, user_id, content, created_at')
                .eq('devotion_id', devotionId)
                .order('created_at', { ascending: true });
            if (error) {
                console.error('Unable to load devotion comments:', error);
                render(container, client, devotionId, [], user, onLogin, 'Could not load comments right now.', isOpen, true, isAdmin);
                return;
            }
            render(container, client, devotionId, comments, user, onLogin, message, isOpen, false, isAdmin);
        } catch (error) {
            console.error('Unable to load devotion comments:', error);
            render(container, client, devotionId, [], user, onLogin, 'Could not load comments right now.', isOpen, true, isAdmin);
        }
    }

    async function loadForPosts(client, posts, user, onLogin, isAdmin = false) {
        if (posts.length === 0) return;
        const devotionIds = posts.map(post => post.devotionId);
        try {
            const { data: comments, error } = await client
                .from(table)
                .select('id, devotion_id, user_id, content, created_at')
                .in('devotion_id', devotionIds)
                .order('created_at', { ascending: true });
            if (error) {
                console.error('Unable to load devotion comments:', error);
                posts.forEach(post => render(
                    post.container,
                    client,
                    post.devotionId,
                    [],
                    user,
                    onLogin,
                    'Could not load comments right now.',
                    false,
                    true,
                    isAdmin
                ));
                return;
            }

            const commentsByDevotion = new Map(devotionIds.map(id => [id, []]));
            comments.forEach(comment => commentsByDevotion.get(comment.devotion_id).push(comment));
            posts.forEach(post => render(
                post.container,
                client,
                post.devotionId,
                commentsByDevotion.get(post.devotionId),
                user,
                onLogin,
                '',
                false,
                false,
                isAdmin
            ));
        } catch (error) {
            console.error('Unable to load devotion comments:', error);
            posts.forEach(post => render(
                post.container,
                client,
                post.devotionId,
                [],
                user,
                onLogin,
                'Could not load comments right now.',
                false,
                true,
                isAdmin
            ));
        }
    }

    window.hogDevotionComments = { loadForPosts };
})();
