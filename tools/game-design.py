"""Makes game-design.html from index.html: a separate version that opens with the slot game sample.
It only reads index.html, so the original design site stays as it is."""
import re
s = open('index.html', encoding='utf-8').read()

def swap(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a)
    s = s.replace(a, b)

SLOTS = '''<section class="band" id="slots"><div class="in">
  <div class="head"><h2>One night in the forest, from the lobby to the last candle</h2>
  <div class="txt"><p class="lead">This is a game UI sample set in the world of Seven Witches, the role-playing game I’m developing. Every screen works, and the coins are only for play.</p>
  <p>Tiella is my sculpt, and the charms come from my game. Claude modeled the charms and the forest, laid out the screens and wrote the code. I played it and gave notes on what looked wrong.</p></div></div>
  <ol class="tri quad">
    <li><img src="slots-lobby.webp" width="720" height="1560" loading="lazy" alt="Lobby: Tiella in a moonlit forest above an event banner, an hourly gift and game tiles."><div><h3>Lobby</h3><p>The event, the free gift and the games are all one tap away.</p></div></li>
    <li><img src="slots-reels.webp" width="720" height="1560" loading="lazy" alt="Slot game: five reels of charms in a gold frame, with the winning charms lit up and the amount won below."><div><h3>Reels</h3><p>Winning charms stay bright while the rest fade, so you can see why you won.</p></div></li>
    <li><img src="slots-event.webp" width="720" height="1560" loading="lazy" alt="Event: Tiella raises her arm over seven candles, three of them lit."><div><h3>Holiday event</h3><p>Spins collect flames. Each candle you light gives a gift and makes the night brighter.</p></div></li>
    <li><img src="slots-shop.webp" width="720" height="1560" loading="lazy" alt="Coin shop: three coin packs with their prices, the largest one highlighted."><div><h3>Coin shop</h3><p>The amount and the price come first, and the best deal says why.</p></div></li>
  </ol>
</div></section>
'''
NOTES = '''    <li><blockquote>“The background feels a bit flat to me compared to Tiella and the charms”</blockquote><div class="ba"><figure><img src="note-forest-before.webp" width="720" height="720" loading="lazy" alt="Tiella in front of flat, plain trees and a simple moon."><figcaption>Before</figcaption></figure><figure><img src="note-forest-after.webp" width="720" height="720" loading="lazy" alt="Tiella in a detailed forest with layered trees, a cratered moon and a cottage."><figcaption>After</figcaption></figure></div><p>The forest was rebuilt in 3D, with moonlight, a lantern path and a cottage on the hill.</p></li>
    <li><blockquote>“The lantern crashes into Tiella’s hair in an odd way”</blockquote><div class="ba"><figure><img src="note-hair-before.webp" width="720" height="720" loading="lazy" alt="A glowing round cottage whose roof pokes into Tiella’s hair."><figcaption>Before</figcaption></figure><figure><img src="note-hair-after.webp" width="720" height="720" loading="lazy" alt="A wooden cottage with a pointed roof, clear of Tiella’s hair."><figcaption>After</figcaption></figure></div><p>It was meant to be a cottage. If it looks like a lantern, it isn’t working, so it became a proper house and moved away from her.</p></li>
'''
parts = dict((m[1], m[0]) for m in re.finditer(r'<section class="band" id="(\w+)">.*?</section>\n', s, re.S))
parts['slots'] = SLOTS
start, end = s.index('<section class="band"'), s.index('</main>')
s = s[:start] + '\n'.join(parts[k] for k in ('slots', 'tiella', 'rules', 'jar', 'stitch', 'tigrinya')) + s[end:]
s = re.sub(r'    <li><blockquote>“Let’s pick one.*?</li>\n', '', s, count=1, flags=re.S)
swap('  <ul class="notes">\n', '  <ul class="notes">\n' + NOTES)
swap('<a href="#jar">Money Jar</a><a href="#stitch">Cross stitch</a><a href="#tigrinya">Tigrinya</a><a href="#tiella">Game</a><a href="#rules">How I work</a>',
     '<a href="#slots">Slot game</a><a href="#tiella">Tiella</a><a href="#rules">How I work</a><a href="#jar">Money Jar</a><a href="#stitch">Cross stitch</a><a href="#tigrinya">Tigrinya</a>')
swap('I turn ideas into working products with AI</h1>', 'I design games and bring them to life with AI</h1>')
swap('a designer in Tel Aviv who also leads a customer support team. I find what people struggle with, then design something better and build it with AI.',
     'a graphic designer in Tel Aviv. I sculpt characters, build game worlds and direct AI until every screen looks and plays the way it should.')
swap('<a class="btn" href="#jar">See how I got here</a>', '<a class="btn" href="#slots">See the screens</a>')
swap('This is Money Jar, my budgeting app. Press Try it, then tap the pink plus and spend something.', 'This is my slot game sample. Press Try it, pick a charm and spin.')
hero = re.search(r'  <div class="demo" data-app="money-jar".*?</video></div></div>\n', s, re.S)[0]
swap(hero, '  <div class="demo" data-app="seven-witches-slots" data-name="Seven Witches slot game"><div class="screen"><video src="seven-witches-slots.mp4" poster="slots-lobby.webp" muted loop playsinline controls preload="none" aria-label="Silent recording of the slot game: collecting a gift, spinning the reels and lighting candles in the event."></video></div></div>\n')
swap('I’m looking for a product design role with AI at its center', 'I’m looking for a game design role where AI is part of the work')
swap('<title>AI design portfolio</title>', '<title>Game design portfolio</title>')
swap('Daniel Wolfson Landau is a graphic designer who builds apps, games and websites with AI. Use three of the apps right on the page.', 'Daniel Wolfson Landau is a graphic designer who makes games with AI. Play a slot game sample and turn a 3D character right on the page.')
swap('Working apps and a game character, directed by a designer and built with AI.', 'A playable slot game sample and a 3D character, directed by a designer and built with AI.')
swap('ai-portfolio/share.jpg', 'ai-portfolio/share-game-design.jpg')
s = s.replace('="https://dcheshirecat.github.io/ai-portfolio/"', '="https://dcheshirecat.github.io/ai-portfolio/game-design.html"')
s = re.sub(r'<meta name="claude:search".*?>\n', '', s)
s = s.replace('</style>', '''#slots{background:var(--ice);color:#1f0e1c;color-scheme:light}
.quad{grid-template-columns:repeat(4,minmax(0,1fr));gap:36px}
@media(max-width:1000px) and (min-width:701px){.quad{grid-template-columns:1fr 1fr}}
@media(max-width:700px){.quad{grid-template-columns:minmax(0,1fr);gap:0}}
</style>''', 1)
open('game-design.html', 'w', encoding='utf-8').write(s)
