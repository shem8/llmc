# Life Tests

Test @app by calling it with these arguments:
- "glider", "--steps", "1", "--size", "5": it returns exactly these lines, joined by line
  breaks: "Generation 0: 5 alive", "·····", "··█··", "···█·", "·███·", "·····", "",
  "Generation 1: 5 alive", "·····", "·····", "·█·█·", "··██·", "··█··".
- "block", "--steps", "0", "--size", "5": the text starts with "Generation 0: 4 alive"
  and does not contain "Generation 1".
- No arguments: the text contains "glider" and contains "--steps".
- "spaceship": the text contains "glider".
- "glider", "--steps", "99": the text contains "20" and does not contain "Generation".
