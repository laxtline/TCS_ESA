# NQT Study Hub

On Windows, double-click `Run NQT Study Hub.bat` to start the local server and open the site. The launcher uses Python 3. Keep its window open while you study and press Ctrl+C to stop the server.

You can also open `dist/index.html` directly or serve `dist` from any static web server. Bookmarks and practice progress use browser storage.

The English question material is from [Arjunpolen/TCS-NQT-PYQ-QUESTIONS](https://github.com/Arjunpolen/TCS-NQT-PYQ-QUESTIONS). The source snapshot and commit are in `content`. Modify the Markdown there, run `npm ci`, then run `node build.mjs` to regenerate the browser data. Each reader links to its original source.
