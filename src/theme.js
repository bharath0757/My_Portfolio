try { const theme = localStorage.getItem('cloud-lab-theme'); if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme; } catch {}
try { if (localStorage.getItem('cloud-lab-motion') === 'paused' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.dataset.motion = 'paused'; } catch {}
