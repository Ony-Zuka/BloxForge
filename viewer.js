document.getElementById('image').src = decodeURIComponent(location.hash.slice(1));
document.onclick = () => window.close();
document.onkeydown = () => window.close();
