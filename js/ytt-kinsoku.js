/* カッコや句読点の前後で行が折れないようにする（iPhoneのSafari対策）
   - budoux-init.js のあとに読み込む（defer の順番で、BudouX が <wbr> を入れ終わってから動く）
   - Safari は word-break: keep-all のとき「（」の直後や「・」「）」の直前で折り返してしまうため、
     ①カッコ・句読点のとなりの <wbr> を外し、②「（＋次の1文字」「前の1文字＋）、。・」を折り返さない小さな枠に入れる
   - 2026-12-15 Web版YTTの導入方法3ページと Fundora のはじめ方ページだけで使用 */
(function () {
    var OPEN = '（「『【〔［(';
    var CLOSE = '）」』】〕］)、。・：！？';
    var SKIP = 'script,style,textarea,noscript,code,pre,svg,option';
    var RE = /[（「『【〔［(]+[^\s（「『【〔［(）」』】〕］)、。・：！？]|[^\s（「『【〔［(]?[）」』】〕］)、。・：！？]+/g;

    function isText(n) { return n && n.nodeType === 3; }

    function run() {
        if (!document.body.classList.contains('budoux-ready')) return;

        // ① カッコ・句読点のとなりの <wbr> を外す
        var parents = [];
        Array.prototype.forEach.call(document.body.querySelectorAll('wbr'), function (w) {
            var prev = w.previousSibling, next = w.nextSibling;
            var prevEnd = isText(prev) && prev.nodeValue ? prev.nodeValue.slice(-1) : '';
            var nextStart = isText(next) && next.nodeValue ? next.nodeValue.charAt(0) : '';
            if ((prevEnd && OPEN.indexOf(prevEnd) >= 0) || (nextStart && CLOSE.indexOf(nextStart) >= 0)) {
                parents.push(w.parentNode);
                w.parentNode.removeChild(w);
            }
        });
        parents.forEach(function (p) { if (p) p.normalize(); });

        // ② 「（＋次の1文字」「前の1文字＋閉じカッコ・句読点」を折り返さない枠に入れる
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
            acceptNode: function (n) {
                var p = n.parentNode;
                if (!n.nodeValue || !p || (p.closest && p.closest(SKIP))) return NodeFilter.FILTER_REJECT;
                RE.lastIndex = 0;
                return RE.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
            }
        });
        var nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(function (n) {
            var v = n.nodeValue, last = 0, m;
            var frag = document.createDocumentFragment();
            RE.lastIndex = 0;
            while ((m = RE.exec(v))) {
                if (m[0].length < 2) continue;
                if (m.index > last) frag.appendChild(document.createTextNode(v.slice(last, m.index)));
                var s = document.createElement('span');
                s.style.whiteSpace = 'nowrap';
                s.textContent = m[0];
                frag.appendChild(s);
                last = m.index + m[0].length;
            }
            if (last === 0) return;
            if (last < v.length) frag.appendChild(document.createTextNode(v.slice(last)));
            n.parentNode.replaceChild(frag, n);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
})();
