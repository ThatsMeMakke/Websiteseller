const button = document.querySelector('#print-poster');
button.hidden = false;
button.addEventListener('click', () => window.print());
