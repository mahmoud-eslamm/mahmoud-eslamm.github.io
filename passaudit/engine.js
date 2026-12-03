// JS port of passaudit.strength and passaudit.passphrase (Python, in the repo root).
// Keep in sync with the Python code. See README.md.
(function (global) {
const COMMON = new Set(["000000", "111111", "123123", "123456", "1234567", "12345678", "123456789", "1234567890", "1q2w3e4r", "1qaz2wsx", "abc123", "admin", "administrator", "asdfgh", "asdfghjkl", "baseball", "batman", "changeme", "default", "dragon", "football", "freedom", "hello", "hello123", "hunter", "iloveyou", "jordan", "letmein", "login", "master", "michael", "monkey", "p@ssw0rd", "p@ssword", "passw0rd", "password", "password1", "password123", "princess", "qwerty", "qwerty123", "qwertyuiop", "secret", "shadow", "sunshine", "superman", "trustno1", "welcome", "whatever", "zaq12wsx", "zxcvbnm"]);
const DICT = ["admin", "autumn", "black", "blue", "cloud", "computer", "cyber", "demo", "dragon", "eagle", "football", "green", "guest", "hacker", "hello", "hockey", "house", "internet", "lion", "login", "love", "master", "monkey", "mountain", "music", "ocean", "password", "planet", "river", "secret", "server", "shadow", "soccer", "spring", "summer", "test", "tiger", "user", "welcome", "white", "winter", "wolf", "world"];
const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];
const LEET = { "0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };
const WORDS = ["able", "acid", "aged", "also", "area", "army", "away", "baby", "back", "ball", "band", "bank", "base", "bath", "bear", "beat", "bell", "belt", "best", "bike", "bird", "blow", "boat", "body", "bone", "book", "born", "boss", "bowl", "bulk", "burn", "bush", "busy", "cake", "calm", "camp", "card", "care", "cart", "case", "cash", "cast", "cave", "chat", "chef", "chip", "city", "clay", "club", "coal", "coat", "code", "coin", "cold", "cook", "cool", "cope", "copy", "cord", "core", "cost", "crew", "crop", "dark", "data", "dawn", "deal", "dear", "deep", "deer", "desk", "dial", "dice", "diet", "dish", "dive", "dock", "door", "dose", "down", "draw", "drop", "drum", "duck", "dust", "duty", "each", "earn", "east", "easy", "edge", "face", "fact", "fair", "fall", "farm", "fast", "fate", "fear", "feed", "feel", "fest", "file", "film", "find", "fire", "firm", "fish", "five", "flag", "flat", "flow", "foam", "fold", "food", "foot", "fork", "form", "fort", "four", "free", "frog", "fuel", "full", "fund", "gain", "game", "gate", "gear", "gift", "girl", "give", "glad", "glow", "goal", "goat", "gold", "golf", "good", "grab", "gray", "grid", "grow", "gulf", "hair", "half", "hall", "hand", "hang", "hard", "harm", "hawk", "heal", "heat", "help", "herb", "hero", "hide", "high", "hill", "hint", "hold", "home", "hope", "horn", "host", "hour", "huge", "hunt", "idea", "inch", "iron", "island", "jade", "jazz", "join", "joke", "jump", "jury", "keen", "keep", "kind", "king", "kiss", "kite", "knee", "knot", "know", "lake", "lamp", "land", "lane", "last", "lawn", "lead", "leaf", "lens", "life", "lift", "line", "link", "list", "live", "load", "loan", "lock", "long", "loop", "lost", "loud", "lung", "mail", "main", "make", "mall", "mane", "many", "map", "mark", "mask", "mass", "math", "meal", "meet", "melt", "menu", "mild", "mile", "milk", "mind", "mine", "mint", "miss", "mode", "moon", "more", "moss", "most", "move", "much", "nail", "name", "navy", "near", "neck", "nest", "news", "next", "nice", "nine", "node", "none", "noon", "note", "oats", "ocean", "odd", "once", "only", "open", "oval", "oven", "pace", "pack", "page", "paid", "pair", "palm", "park", "part", "pass", "past", "path", "peak", "pear", "pine", "pink", "pipe", "plan", "play", "plot", "plum", "poem", "pole", "pond", "pool", "port", "post", "pour", "pure", "push", "quick", "quiet", "race", "rack", "rain", "rank", "rare", "rate", "read", "real", "rely", "rent", "rest", "rice", "rich", "ride", "ring", "rise", "road", "rock", "roof", "room", "root", "rope", "rose", "rule", "rush", "safe", "sail", "salt", "sand", "save", "scan", "seat", "seed", "self", "sell", "send", "ship", "shop", "show", "side", "sign", "silk", "sing", "site", "size", "skin", "slow", "snow", "soft", "soil", "solo", "song", "soon", "sort", "soul", "soup", "spot", "star", "stay", "step", "stop", "swim", "tail", "tale", "talk", "tall", "tape", "task", "team", "tell", "tent", "test", "text", "thin", "tide", "tile", "time", "tiny", "tone", "tool", "town", "tree", "trip", "true", "tube", "tune", "turn", "twin", "type", "unit", "upon", "urge", "vase", "vast", "view", "vine", "visa", "wage", "wait", "walk", "wall", "warm", "wave", "weak", "wear", "week", "well", "west", "wide", "wild", "will", "wind", "wine", "wing", "wire", "wise", "wish", "wolf", "wood", "wool", "word", "work", "yard", "year", "zero", "zone"];
const LABELS = [[20, 'very weak'], [40, 'weak'], [60, 'fair'], [80, 'strong'], [101, 'very strong']];
const rev = (s) => Array.from(s).reverse().join('');
const round1 = (x) => Math.round(x * 10) / 10;
function charsetSize(p) {
    let n = 0;
    if (/[a-z]/.test(p))
        n += 26;
    if (/[A-Z]/.test(p))
        n += 26;
    if (/\p{Nd}/u.test(p))
        n += 10;
    if (/[^A-Za-z0-9]/.test(p))
        n += 33;
    return n;
}
function estimateEntropy(p) {
    const pool = charsetSize(p);
    return pool ? Array.from(p).length * Math.log2(pool) : 0;
}
function hasSequence(p) {
    const chars = Array.from(p.toLowerCase());
    for (let i = 0; i + 3 <= chars.length; i++) {
        const chunk = chars.slice(i, i + 3);
        const codes = chunk.map((c) => c.codePointAt(0));
        const step = codes[1] - codes[0];
        if ((step === 1 || step === -1) && codes[2] - codes[1] === step)
            return true;
        const s = chunk.join('');
        for (const row of ROWS)
            if (row.includes(s) || rev(row).includes(s))
                return true;
    }
    return false;
}
function findIssues(p) {
    if (!p)
        return ['empty password'];
    const issues = [];
    const lowered = p.toLowerCase();
    const plain = Array.from(lowered).map((c) => LEET[c] ?? c).join('');
    const len = Array.from(p).length;
    if (COMMON.has(lowered) || COMMON.has(plain))
        issues.push('appears in common-password lists');
    if (len < 8)
        issues.push('shorter than 8 characters');
    else if (len < 12)
        issues.push('shorter than 12 characters');
    if (DICT.some((w) => lowered.includes(w) || plain.includes(w)))
        issues.push('contains a dictionary word');
    if (hasSequence(p))
        issues.push('contains a sequence (abc, 123, qwe...)');
    if (/(.)\1{2,}/su.test(p))
        issues.push('contains repeated characters (aaa)');
    if (/^\p{Nd}+$/u.test(p))
        issues.push('digits only');
    else if (/^\p{L}+$/u.test(p))
        issues.push('letters only');
    if (/^[\s\S]*(19|20)\d{2}$/.test(p))
        issues.push('ends with a year');
    return issues;
}
function paCheck(password) {
    const issues = findIssues(password);
    const entropy = estimateEntropy(password);
    let penalty = 0;
    for (const issue of issues) {
        if (issue.includes('common-password'))
            penalty += 1;
        else if (issue.startsWith('shorter than 8'))
            penalty += 0.3;
        else if (issue.startsWith('shorter than 12'))
            penalty += 0.05;
        else
            penalty += 0.2;
    }
    const effective = Math.max(0, entropy * (1 - Math.min(penalty, 1)));
    const score = Math.min(100, Math.floor((effective / 80) * 100));
    const label = LABELS.find(([limit]) => score < limit)[1];
    return { score, label, entropy: round1(entropy), issues };
}
function randBelow(n) {
    const max = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do {
        crypto.getRandomValues(buf);
    } while (buf[0] >= max);
    return buf[0] % n;
}
function paGenerate(words, separator, capitalize, digit) {
    const chosen = Array.from({ length: words }, () => WORDS[randBelow(WORDS.length)]);
    const out = capitalize ? chosen.map((w) => w.charAt(0).toUpperCase() + w.slice(1)) : chosen;
    if (digit)
        out[randBelow(words)] += String(randBelow(10));
    const entropy = words * Math.log2(WORDS.length) + (digit ? Math.log2(10) : 0);
    return { passphrase: out.join(separator), entropy: round1(entropy) };
}
global.PassAudit = { paCheck: paCheck, paGenerate: paGenerate };
})(window);
