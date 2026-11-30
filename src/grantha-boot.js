// Avoid laying out every manuscript chapter before the small controller starts.
// A failed module restores the full static document automatically.
document.documentElement.dataset.granthaBoot = 'loading';
window.setTimeout(() => { delete document.documentElement.dataset.granthaBoot; }, 4000);
