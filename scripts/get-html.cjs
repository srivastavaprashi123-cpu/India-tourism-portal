const https = require('https');

const options = {
  hostname: 'github.com',
  path: '/sab99r/India-State-and-Union-Territories-SVG-Map',
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  }
};

function fetchHtml(urlPath) {
  options.path = urlPath;
  return new Promise((resolve) => {
    https.get(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        // Find any svg links
        const matches = [...data.matchAll(/href="([^"]+\.svg)"/g)].map(m => m[1]);
        const uniqueMatches = [...new Set(matches)];
        console.log(`URL path checked: ${urlPath}, status: ${res.statusCode}`);
        console.log(`Found SVG matches:`, uniqueMatches);
        
        // Let's also look for branch indicators
        // Usually GitHub links are like /user/repo/blob/branch/file.svg
        resolve(uniqueMatches);
      });
    }).on('error', (e) => {
      console.log(`Error: ${e.message}`);
      resolve([]);
    });
  });
}

async function run() {
  await fetchHtml('/sab99r/India-State-and-Union-Territories-SVG-Map');
  await fetchHtml('/Anujarya30/India-State-and-Union-Territories-SVG-Map');
}

run();
