# Mens Buddhi

The Decision Oracle: an overdramatic answer to every yes-or-no question, plus a foundry for excuses about being late.

## The name

*Mens* is Latin for mind. *Buddhi* (बुद्धि) is Sanskrit for intellect, the faculty that decides. Together they make a very grand name for something that mostly says "Fine. Yes".

## Features

**Consult the Oracle**

- Ask any yes-or-no question. The Oracle insists on a question mark and refuses "why" and "how" questions, because it only deals in verdicts.
- Five moods, each with its own rituals, verdicts and attitude: Serene, Melodramatic, Petty, Underslept and Bureaucratic.
- A ceremony before every answer: candles flare, the orb swirls, three ritual lines appear, then the eye opens and the verdict is stamped.
- A confidence meter that is very serious about its numbers. The Melodramatic Oracle regularly goes past 100%.
- Consistent: the same question in the same mood always gets the same answer. Ask twice and it says so.
- Firm opinions on a few subjects. Snacks are always yes. Texting your ex is always no.
- A ledger of the last twelve verdicts, saved in `localStorage` when the browser allows it.

**Excuse foundry**

- Builds a new excuse for lateness from grammatical parts: opener, subject (with the right "a" or "an"), action, object, place, the thing you then had to do, and a closer.
- Plausibility setting: Believable, Stretching it, or Unhinged.
- Formal mode, for excuses that need to go in an email to someone senior.
- Copy button with a select-the-text fallback.

With `prefers-reduced-motion` the ceremony skips its animations and moves quickly. The theme follows your system light or dark setting.

## Run locally

```sh
open index.html
# or
python -m http.server 8000
```

Plain static files, so it is GitHub Pages ready.

## Usage

Ask, in Petty mood:

```
Should I clean the kitchen tonight?

  It answers a different question first, out of spite.
  It checks whether you said please. You did not say please.
  The orb is polished with exaggerated slowness.

  Yes, whatever
  Go on, then. Don't come crying to the orb afterwards.
  Confidence 71.6%   Margin of error: exactly as wide as your attitude.
```

Ask "Should I order pizza?" in Melodramatic mode and the snack rule kicks in:

```
  Yes. Destiny demands it
  On matters of snacks the Oracle has never once said no.
  Confidence 109.7%   Measured in heartbeats per tragic gesture.
```

Excuses at three plausibility levels:

```
Believable:
  I can explain. On my way here, a noisy traffic light accidentally took my bike,
  so naturally I had to go back for it. It won't happen again. Statistically it probably will.

Stretching it:
  So, a pigeon challenged me to a staring contest over my left shoe at the station,
  and I had to win a game of rock paper scissors. It won't happen again. Statistically it probably will.

Unhinged, formal:
  Please accept my apologies; an ancient raccoon turned into a small cloud and absorbed
  the concept of Tuesday on the wrong side of the mirror, and I was obliged to fill in
  three separate forms. I remain, as ever, slightly behind schedule.
```

## License

MIT, see [LICENSE](LICENSE).
