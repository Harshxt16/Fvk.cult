const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const ABOUT_PAGE = path.join(__dirname, 'public', 'assets', 'aistudio', 'FVK_Cult___About_Us_035b9b3d.html');
const BRAND_DEALS_PAGE = path.join(__dirname, 'public', 'assets', 'aistudio', 'Brand_Deals___Lipstick_Scroll_6c4fe598.html');

app.use(express.static(__dirname));
app.use(express.static(path.join(__dirname, 'public')));

app.get(['/about', '/about.html'], (req, res) => {
  res.sendFile(ABOUT_PAGE);
});

app.get(['/brand-deals', '/brand-deals.html'], (req, res) => {
  res.sendFile(BRAND_DEALS_PAGE);
});

app.use((req, res) => {
  if (path.extname(req.path)) {
    return res.status(404).end();
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

module.exports = app;
