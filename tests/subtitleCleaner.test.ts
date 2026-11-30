import { describe, expect, it } from 'vitest';
import { cleanSrtToMovieStyle, parseSrtCues } from '../electron/downloader/subtitleCleaner';

const REAL_YOUTUBE_ROLLUP_SRT = `1
00:00:00,000 --> 00:00:04,789

Does your AK look like this?

2
00:00:04,789 --> 00:00:04,799

 

3
00:00:04,799 --> 00:00:06,309

Well, after this guide, it should look

4
00:00:06,309 --> 00:00:06,319
Well, after this guide, it should look
 

5
00:00:06,319 --> 00:00:18,870
Well, after this guide, it should look
like this.

6
00:00:18,870 --> 00:00:18,880

 

7
00:00:18,880 --> 00:00:21,269

Nice. Let's go. Welcome to mastering the

8
00:00:21,269 --> 00:00:21,279
Nice. Let's go. Welcome to mastering the
 

9
00:00:21,279 --> 00:00:23,670
Nice. Let's go. Welcome to mastering the
AK in under 5 minutes. In this guide, I
`;

describe('cleanSrtToMovieStyle', () => {
  it('transforms YouTube 2-line roll-up auto-subtitles into single-line cinema subtitles', () => {
    const cleaned = cleanSrtToMovieStyle(REAL_YOUTUBE_ROLLUP_SRT);
    const cues = parseSrtCues(cleaned);

    expect(cues.map((c) => c.lines)).toEqual([
      ['Does your AK look like this?'],
      ['Well, after this guide, it should look'],
      ['like this.'],
      ["Nice. Let's go. Welcome to mastering the"],
      ['AK in under 5 minutes. In this guide, I'],
    ]);

    // Verify no cue overlaps with the next cue
    for (let i = 0; i + 1 < cues.length; i++) {
      expect(cues[i].endMs).toBeLessThanOrEqual(cues[i + 1].startMs);
    }
  });

  it('preserves genuine 2-line human-authored dialogue subtitles without stripping lines', () => {
    const humanSrt = `1
00:00:01,000 --> 00:00:03,500
- Assalomu alaykum!
- Va alaykum assalom, xush kelibsiz!

2
00:00:03,600 --> 00:00:06,000
Bugun darsimizni boshlaymiz.
`;
    const cleaned = cleanSrtToMovieStyle(humanSrt);
    const cues = parseSrtCues(cleaned);
    expect(cues).toHaveLength(2);
    expect(cues[0].lines).toEqual([
      '- Assalomu alaykum!',
      '- Va alaykum assalom, xush kelibsiz!',
    ]);
    expect(cues[1].lines).toEqual(['Bugun darsimizni boshlaymiz.']);
  });
});
