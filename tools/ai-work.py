"""Makes ai-work.html from index.html: same work, different order, opening and closing."""
import re
s = open('index.html', encoding='utf-8').read()

def swap(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a)
    s = s.replace(a, b)

parts = dict((m[1], m[0]) for m in re.finditer(r'<section class="band" id="(\w+)">.*?</section>\n', s, re.S))
start, end = s.index('<section class="band"'), s.index('</main>')
s = s[:start] + '\n'.join(parts[k] for k in ('needs', 'tigrinya', 'jar', 'stitch', 'tiella', 'rules')) + s[end:]
swap('I turn ideas into working products with AI</h1>', 'I find where people get stuck, then I build the fix</h1>')
swap('a designer in Tel Aviv who also leads a customer support team. I find what people struggle with, then design something better and build it with AI.',
     'and I manage an international support team at Wolt. I also have a background in teaching and graphic design, and I use AI to turn what I notice into working apps.')
swap('<a class="btn" href="#jar">See how I got here</a>', '<a class="btn" href="#needs">See what I fix</a>')
swap('<a href="#jar">Money Jar</a><a href="#stitch">Cross stitch</a><a href="#tigrinya">Tigrinya</a>', '<a href="#needs">What I fix</a><a href="#tigrinya">Tigrinya</a><a href="#jar">Money Jar</a><a href="#stitch">Cross stitch</a>')
swap('I bring the same questions to my apps: where do people get stuck, and what are they afraid of losing?</p>',
     'I coach the team, handle escalated cases, and bring the same questions to my apps: where do people get stuck, and what are they afraid of losing?</p>')
swap('I’m looking for a product design role with AI at its center', 'I’m looking for a role where AI is part of the work')
swap('I trained in graphic design at Shenkar College, interned at Enter Digital Studio and now manage an international support team at Wolt.',
     'That could be building tools and prototypes, creative work, or helping people use AI well. I manage an international support team at Wolt, after a year of answering customers there myself. Before that I planned weekly lessons as a youth group counselor, worked as a teacher’s aide and trained in graphic design at Shenkar College.')
# The résumé button opens the training résumé.
swap('Daniel-Wolfson-Landau-Resume.pdf', 'Daniel-Wolfson-Landau-Resume-AI-Builder.pdf')
swap('<title>AI design portfolio</title>', '<title>AI work portfolio</title>')
swap('Daniel Wolfson Landau is a graphic designer who builds apps, games and websites with AI.', 'Daniel Wolfson Landau manages a support team, has a background in teaching and design, and builds working apps with AI.')
swap('Working apps and a game character, directed by a designer and built with AI.', 'A support team manager who builds working apps with AI.')
swap('ai-portfolio/share.jpg', 'ai-portfolio/share-ai-work.jpg')
s = s.replace('content="https://dcheshirecat.github.io/ai-portfolio/"', 'content="https://dcheshirecat.github.io/ai-portfolio/ai-work.html"').replace('href="https://dcheshirecat.github.io/ai-portfolio/"', 'href="https://dcheshirecat.github.io/ai-portfolio/ai-work.html"')
s = re.sub(r'<meta name="claude:search".*?>\n', '', s)
s = s.replace('</style>', '#needs{background:var(--paper)}\n</style>', 1)
open('ai-work.html', 'w', encoding='utf-8').write(s)

# The old address is on résumés already sent, so it forwards to the new one.
open('customer-success.html', 'w', encoding='utf-8').write("""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>AI work portfolio</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="canonical" href="https://dcheshirecat.github.io/ai-portfolio/ai-work.html">
<meta http-equiv="refresh" content="0;url=ai-work.html">
<script>location.replace('ai-work.html' + location.hash)</script>
</head><body><p><a href="ai-work.html">Daniel Wolfson Landau, AI work</a></p></body></html>
""")
