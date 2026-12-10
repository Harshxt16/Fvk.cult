const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const ABOUT_PAGE = path.join(__dirname, 'public', 'assets', 'aistudio', 'FVK_Cult___About_Us_035b9b3d.html');

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(__dirname));

app.get(['/about', '/about.html'], (req, res) => {
  res.sendFile(ABOUT_PAGE);
});

app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
