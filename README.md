# Keylith 1.4.0

Keylith is a piano practice app for Windows and the web. It helps you learn to read sheet music, find notes on the keyboard, and play in time. You can start with the on-screen piano or your computer keyboard, or connect a MIDI keyboard to practice on your own instrument.

## What you can do with Keylith

- **Learn to read music.** The guided course starts with three notes around middle C and builds up to short sight-reading exercises. Review the notes you miss and track your progress across keys and clefs.
- **Explore scales and chords.** Hear how chord inversions sound, compare the three forms of minor, and test your ear by identifying scales.
- **Practice a song one hand at a time.** Choose a built-in piece or import a MIDI file. Follow the moving notes or simplified sheet music and let Keylith play the other hand’s part.
- **Work on accuracy and timing.** In **Practice**, Keylith waits for you to play the right notes. In **Rhythm**, it shows how early or late you played each note. **Progress** helps you find the measures that need the most work.

For example, if you keep stumbling over the same two measures, loop them at 60% speed and practice the right hand with left-hand accompaniment. Once the notes feel comfortable, switch to **Rhythm** to check your timing. You can also set playback to speed up by five percentage points on each repeat until you reach full tempo.

## Getting started

Keylith runs locally. On Windows x64, install .NET Framework 4.8 and the Microsoft Edge WebView2 Runtime, then run `Keylith.exe` from the project folder or the extracted 1.4 archive. You can also open `Keylith.html` in Edge or Chrome. The browser version uses Web MIDI and keeps a separate library.

English is the default language. To switch to Polish, click the gear icon and choose **Language → Polski → Apply**. Keylith remembers your choice. In the English interface, use **Rhythm** for timing practice, **Practice** for step-by-step exercises, and **Progress** to review past attempts.

## Learn → Reading course in 1.4

For your first lesson, choose **Major → C major → Treble clef**. If you prefer Polish note names, select **Polski · H** under **Note names**. On the course map, click **Listen** and follow the labeled notes as the scale plays.

Choose **First three notes**. Start with middle C (C4) on the first ledger line below the staff. D4 sits just above that line, and E4 sits on the bottom line of the staff. On the keyboard, look for C immediately to the left of a group of two black keys.

1. **First three notes** introduces the first three notes of the scale. You can see their names on the keys and each note’s position on the staff.
2. **The key signature** shows how sharps and flats affect the notes you play. In G major, see why you play F♯ where you see an F. In C major, practice the first five scale degrees without sharps or flats.
3. **One octave** mixes notes from across the octave. In classical melodic minor, you’ll also see both forms of the sixth and seventh degrees. Read each accidental together with the key signature.
4. **Intervals** presents pairs of notes. Follow the direction and distance from a second to a fifth. One step on the staff takes you from a line to an adjacent space or vice versa. The number of semitones depends on the key and any accidentals.
5. **One measure** combines notes into four short melodies, each one measure long.
6. **Sight-reading** gives you three two-measure passages. Try looking ahead to the next note before playing the current one.

Play the blue note on the on-screen keyboard or via MIDI. If you make a mistake, try the same note again. **Hint** explains the note’s position and spelling. **Show answer** also plays the note and highlights the key.

You earn one point for each note you play correctly on the first try without help. A mistake or a hint costs you that point, but further attempts on the same note carry no additional penalty. You need at least 80% to pass. You can play the stages in any order.

**Review mistakes** brings back notes that need more practice. After a single mistake, two correct readings without help remove the note from review. Frequent mistakes require more repetitions. Choose **Course map** to switch stages or **Resume** to pick up where you left off.

Keylith saves progress locally for each combination of 15 key signatures, four scale types (major and three forms of minor), and two clefs. Changing the language or note names preserves your scores. Expand **Your progress in other keys** to compare keys and choose your next one. After C major, try G major and F major.

The course checks pitch and octave at your own pace. The last two stages use quarter notes in 4/4 time. After completing a stage, you can listen to the material and choose **Add to library** to save it as a 60 BPM exercise. To check your timing, use **Rhythm** in the player.

## Learning the basics

Open **Learn → Scales**. Select **Major**, **C major**, and **Treble clef**. Click **Listen**, then play the same keys from C4 to C5. **How to read music** explains staff positions and accidentals in English and Polish.

- **Read notes** presents the eight notes of the selected scale one at a time. Play on screen or connect an instrument using the **MIDI** button before opening **Learn**. The octave matters. Your score counts correct first attempts. **Show answer** reveals the key without awarding a point.
- **Key signatures** shows the treble clef on the left and the bass clef on the right. The sharps and flats apply in every octave. Each of the 15 signatures, from seven flats to seven sharps, pairs a major key with its relative minor. Some keys, such as F♯ major and G♭ major, sound identical on the piano. Select a key name to open its scale.
- **Chords** offers triads, seventh chords, and their inversions on all seven scale degrees. **Listen** plays the notes together. **Arpeggio** plays them in sequence. In natural minor, the triad on the fifth degree is minor. Musicians often raise the seventh degree, so in A minor you’ll also encounter E major or E7 with G♯. The list covers only some of the chords you’ll find in music.
- **Note names** lets you choose English names, Polish names, or fixed-do solfège in **Learn**. Polish H corresponds to English B, and Polish B corresponds to B♭. Chord symbols and the player use English names. Since version 1.2, Keylith labels middle C as C4 (MIDI 60). Earlier versions labeled it C5. The pitches sound the same as before.
- **Add to library** saves a scale going up and down or a chord played first as an arpeggio and then all at once. Exercises start at 60 BPM. Keylith assigns treble-clef exercises to the right hand and bass-clef exercises to the left. These are practice suggestions. Either hand can play in either clef.

When importing MIDI files, Keylith uses the first key signature. The preview omits later key signature changes and may spell individual notes differently from the original score.

## What’s new in Learn 1.3

**Compare minor** lets you explore three forms of minor in the same key. Start with A minor. Click individual notes or listen to the scale in both directions. Compare Em → Am with E → Am. Only one note in the first chord changes, from G to G♯. Listen for how close G♯ sounds to A.

| Mode in Learn | Ascending 6th and 7th in A minor | Descending 7th and 6th | Triad on the 5th degree |
| --- | --- | --- | --- |
| Natural minor | F, G | G, F | Em |
| Harmonic minor | F, G♯ | G♯, F | E |
| Melodic minor | F♯, G♯ | G, F | E ascending, Em descending |

In **Scales** and **Chords**, choose a form of minor under **Mode**. For melodic minor, **Ascending / Descending** also changes the notes used in chords and the note-reading quiz. Keylith follows the classical exercise pattern, where descending melodic minor matches natural minor. Jazz melodic minor follows a different convention, and individual melodies can vary.

**Learn** builds chords by taking every other note of the selected scale. Pieces often combine notes from several forms of minor. In **Compare minor**, the chord buttons use the ascending scale.

The key signature stays the same. Blue accidentals mark changes to individual notes. Raising a flat note may require a natural sign. Raising a sharp note requires a double sharp, shown as an x-shaped symbol on the staff and as ♯♯ in labels.

Scales saved to the library always include both directions. Saved chords retain the selected inversion and notes. Exporting to MIDI and importing again preserves pitches, but MIDI cannot distinguish enharmonic spellings such as F♯ and G♭.

**Ear training** gives you five questions about the sound of ascending scales. Listen at normal or slow speed and compare the example with natural minor in the same key. After answering, check your result and the differences on the sixth and seventh degrees. The score applies only to the current set of questions and stays separate from your song practice history.

## Your first exercise

1. Select **C Major Scale** in the library and click **Practice**.
2. Play with your mouse, computer keyboard, or USB piano. Use the **MIDI** button in the lower-left corner to select a device. If you connect it later, reopen the list.
3. Use **A S D F G H J K** for the white keys and **W E T Y U** for the black keys. Press **Z** or **X** to change octaves. Keylith labels middle C as C4 (MIDI 60).
4. Keylith waits for every note in a chord. You can play them one at a time. Press **Esc** to end the attempt. **Progress** shows your last 50 attempts for the current song. Accuracy is the percentage of all key presses that were correct. Timing and velocity do not affect this score.

## Rhythm training and accompaniment

1. Select **Midnight Drive**, slow playback to 60%, and click **Rhythm** or press **R**. Start with measures 1–2, the right-hand part, left-hand accompaniment, and a timing window of ±160 ms. By default, Keylith suggests the active loop or four measures starting at the current position.
2. After a one-measure count-in, play along with the moving notes. Keylith displays your part and plays the other part if you enable accompaniment. Your notes sound only when you press the keys. Press **M** to toggle the metronome. Press **R** or **Esc**, or pause playback, to end the attempt.
3. The display shows your timing in milliseconds. Negative values mean you played early, positive values mean you played late. Once you’re comfortable with the passage, try ±100 or ±60 ms. Input and audio latency can affect your score.
4. After each passage, you can repeat it, move to the next passage, or choose one of the five measures with the most mistakes. After a step-by-step **Practice** session, the same shortcuts appear in **Progress**. Click a measure to resume with the same mode and part.
5. Your rhythm score reflects the percentage of notes played within the selected window and accounts for missed and extra notes. Each key press can match at most one note of the same pitch. If you’re off by more than 240 ms (256 ms for the widest window), Keylith may count the key press as extra and the expected note as missed. Only the time of the key press matters. Duration and velocity do not affect the score.

Keylith tracks **Rhythm** and **Practice** scores separately. Attempts from version 1.0 have no measure-by-measure details.

## Importing your own music

Click **Open MIDI** or drag a file into the window. You can select up to 12 `.mid` or `.midi` files at once. Keylith supports MIDI formats 0 and 1 with pulses per quarter note (PPQ) timing. Each file can contain up to 60,000 notes and must be 16 MB or smaller. You’ll find a sample in `Examples`.

Use **Solo** to preview tracks. Choose which tracks to include and assign them to hands. With two melodic parts, **Auto** assigns the part with the lower average pitch to the left hand. Otherwise, it splits the notes at middle C. The percussion channel is deselected by default. All selected notes play with a piano sound.

- **Save MIDI copy** preserves the file structure and applies your note selection and transposition.
- **Add to library** saves a practice version.
- **Export** saves the active hand parts as MIDI or WAV using the current tempo and transposition.

Keep your original files. The library has limited local storage and is separate from the previous application’s library.

## Playback

- Press **F11** to toggle full screen. By default, Keylith uses a 16:9 display area. On a 2560 × 1080 monitor, that’s 1920 × 1080. To use the full width, turn off **Settings → Full screen in 16:9** and click **Apply**. The keyboard and note lanes fill the panel width. Collapse the library for more space. **Esc** returns to windowed mode. **F2** toggles the header and library independently of full-screen mode.
- Press **Space** to play or pause. Use the arrow keys to move between measures. **Home** returns to the start of the song or loop. **M** toggles the metronome.
- Click a hand’s name to toggle its part. The **Sheet music** tab shows simplified notation on two staves. Note durations are approximate, and the score omits some rests, ties, and voice details. Keylith uses the first time signature and follows tempo changes.
- In **Settings**, you can enable a one-measure count-in before playback, change hand colors, choose a light or dark keyboard, set the number of visible quarter notes, change the language, and transpose the music.
- To build speed gradually, start at 60%, click the loop icon, select the first and last measures, and choose **+5%**. Playback speeds up by five percentage points after each loop until it reaches 100%. In **Practice**, Keylith saves your score when you finish the passage.

## Learning resources

- [Open Music Theory – Pitches and octaves](https://open-musictheory.github.io/docs/fundamentals/pitches/)
- [Open Music Theory – Scales](https://open-musictheory.github.io/docs/fundamentals/scales/)
- [Open Music Theory – Key signatures](https://open-musictheory.github.io/docs/fundamentals/key-signatures/)
- [Open Music Theory – Triads and seventh chords](https://open-musictheory.github.io/docs/fundamentals/triads/)
- [University of Puget Sound – Chords in minor keys](https://musictheory.pugetsound.edu/mt21c/DiatonicChordsInMinor.html)
- [ZPE – Flats, sharps, and naturals (in Polish)](https://zpe.gov.pl/a/elementy-muzyki---tajemnicze-znaki---bemol-krzyzyk-kasownik/DLDN4kpnn)

## Build and test

With Node.js 24 installed, open PowerShell 7 in the Keylith folder and run `./build.ps1`. The script uses Roslyn and the local WebView2 libraries in `lib`.

The Inter font license is in `src/OFL.txt`. Keylith uses Steinberg’s Bravura font for music notation under the SIL Open Font License 1.1, included in `Bravura-LICENSE.txt`.

Run the tests from the same folder.

```powershell
node tests/reading.cjs
node tests/minor.cjs
node tests/theory.cjs
node tests/rhythm.cjs
node tests/midi.cjs
node tests/audio.cjs
node tests/piano-size.cjs
./Keylith.exe --smoke-test
```

The smoke test uses a separate profile, simulates MIDI input, and exits with code 0 on success.
