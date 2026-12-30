# 29. Making a game like this with AI

One person made this game with [Claude Code](https://claude.com/claude-code), an AI that reads and writes files and runs programs. The person never placed a tree by hand. They said what they wanted, looked at the result, and said what was wrong. This chapter describes how that worked in practice, which habits made the difference, and what to copy for a project of your own.

![The throne hall under the sea, with red pillars, lanterns and a floor that mirrors them](images/room-throne.jpg)

**In short**

- The person decides and judges. The AI builds, measures and shows.
- Pictures of the running game are the most useful tool of all. An AI that cannot see its own work makes ugly things with great confidence.
- Written rules, kept in the repository, turn one good answer into a hundred good answers.
- Many small parts with clear borders let several AI sessions work at the same time.
- Checks that run without a browser catch what eyes miss.

## How it grew

The numbers come from the history of the project.

| Day | What happened |
| --- | --- |
| 21 December 2026 | An early version is brought in: 14 lands, plain toon scenery, walking, flying, a first set of spells |
| 22 December | The whole world gets one shared look. Then most of the lands are rebuilt **on the same day**, each on a branch of its own, and merged |
| 23 to 25 December | Other players, people to talk to, bosses, quests, a map |
| 26 to 30 December | The story, the undersea palace and its throne hall, the luggage train, films, more creatures, many corrections |

That is ten days, more than 500 saved steps and about 68,000 lines of JavaScript in `src/`. The speed is not the interesting part. The interesting part is that it stayed one world, although so many parts were made at the same time. The next sections are about why.

## Decide the look once, in one place

On the second day the look moved out of the single lands into shared files: one light for all surfaces ([src/cast/sunlight.js](../src/cast/sunlight.js)), one final picture ([src/real/lens.js](../src/real/lens.js)), one table of shadow and rim colours ([src/cast/toon.js](../src/cast/toon.js)). A land may set its exposure, its glow and its colours. It may not invent a light model of its own.

Whoever built a land after that got the common look for nothing, and could not break it. Do this **before** you build many scenes, not afterwards.

## Write the rules down

The project keeps short documents that every session reads before it works. For the lands that is one page, the *scene contract*. It says

- what the look is, in words: *"Real construction, painted light. Never photographic, never plastic, never flat blobs."*
- what a land file must contain (`look`, `shots`, `enrich`) and what it is given,
- the budget: 260,000 triangles and 26 meshes for the art layer on a laptop, 80,000 and 16 on a phone,
- what is forbidden: picture files, new libraries, more lights with shadows, real chance,
- how to look at the result and how to test it.

A page like this is worth more than a long prompt. A prompt is gone after the conversation. The page is there for the next hundred.

Here is a form you can copy:

```text
# Scene contract

## The look
<Three sentences. What it is, and what it must never be.>

## What a scene file exports
<name | meaning | allowed values>

## Rules
- Code only. No picture, model or sound files.
- Budget: <triangles>, <draw calls>, on a phone <...>.
- Stay off the paths. Nothing floats, nothing flickers, nothing pops in.
- Chance only with a fixed seed.
- Respect the setting for reduced motion.

## How to look at it
<the command that takes pictures>

## How to test it
<the command that runs the checks>
```

## Give it eyes

A small script opens the game in a browser, puts the camera where you want it, takes a picture and prints the number of draw calls and triangles. It takes about a second for each picture. With it the AI can do what a painter does: step back, look, correct.

The loop for every piece of art was the same:

1. Take the picture before.
2. Say in words what is weak: *"the cliff reads as masonry", "the tent and the lantern overlap from here", "the cloud bank is nearly white, there is no depth in it"*.
3. Change one thing.
4. Take the same picture again and compare.
5. Look from the back, from above and from very close.

You can build the same script for your own game. The explorer in this repository has a small door for it: `window.explorer` can open a land, place the camera and draw one frame at a fixed time. See [explore.js](explorer/explore.js) and [chapter 28](28-test-and-release.md).

> Ask for pictures from the positions a player really has: standing at the start, turning round, walking, flying. A scene that is only pretty from one chosen angle is a poster, not a place.

## Ask for the right thing

What you ask for decides what you get. Compare:

| Weak request | Strong request |
| --- | --- |
| Make the castle more beautiful | The castle must read as a castle from its outline alone. Give it one highest tower, three heights of roofs and a gate at the water |
| Add more details | Where people walk for years the stone is worn. Show that on the steps, the threshold and the handrail |
| It looks fake | All shadows are grey. Give them the violet of the sky, and let the far hills take the colour of the haze |
| Make a snow creature | One plain idea that a child could name: a snowman. It lives only in the snow land |

The last row is a lesson of its own. Elaborate drawings for creatures were turned down again and again. One plain idea for each creature, and each at home in one land only, gave a world one can remember.

Three questions help before every request:

1. **What should somebody feel or notice first?** Start with that sentence.
2. **What must stay as it is?** Name it. An AI happily improves things you loved.
3. **How will we both see that it is done?** A picture from a certain place, a number, a check.

## Draw before you build

For the large animals a flat design sheet came first: the same animal from the front, the side and the back, at the same scale, on an empty background. It served as a reference for proportions. The geometry was then written by hand in code, line by line: see [src/scenery/giants.js](../src/scenery/giants.js) and [src/scenery/tidewing.js](../src/scenery/tidewing.js).

The same habit helps with everything you will look at often. Two or three quick pictures of different ideas cost minutes. A finished wrong idea costs a day.

## Many at once, without a fight

The lands were rebuilt in parallel. That works because each land touches only its own files:

```mermaid
flowchart LR
  A[Shared look and rules] --> B[Lake Aster]
  A --> C[The Veil]
  A --> D[Skysea]
  A --> E[Fjord]
  B --> F[Merge]
  C --> F
  D --> F
  E --> F
  F --> G[All checks] --> H[Look at every land again]
```

- One branch and one folder for each task (`git worktree` gives you a second folder of the same project).
- One file for each land in [src/scenes/](../src/scenes/index.js), and a short list that names them all.
- Shared files are changed alone, never by two sessions at once.
- After every merge somebody walks through the whole world once.

## Never believe "done"

An AI says "done" very easily. Three habits keep it honest:

- **A check must run, and its result must be shown.** The full game has about 70 of them. They walk every path, push against every wall, fly every camera flight and play whole boss fights, without a browser. The ones for the world are in this repository.
- **Somebody else looks at the work.** A fresh session that did not build the thing reviews it. It has no reason to defend it, and it regularly found real mistakes.
- **Say what was not tried.** "Not tried on a real phone" is a useful sentence. Silence is not.

This guide was made in the same way. A small program compares every quoted line with the source and every link with the files: [guide/tools/check.mjs](tools/check.mjs).

## Two tries, then stop

When a repair fails twice, a third guess seldom helps. Stop, take the last tries back, and find out what really happens: make the mistake appear in the smallest possible scene, write down what you see, and only then change something. It sounds slow and it is faster.

## Keep a memory

Conversations end. Two files carry the project from one to the next:

- a **handoff** page: what is finished, what is open, how to start, what the owner decided,
- a list of **corrections**: every time the owner says "not like that", one line with the reason. *"Falling in a fight wakes you at the teleporter, never somewhere else." "No text lists for choosing a colour."*

The second list slowly becomes a portrait of the taste of the owner, and a new session starts with it.

## What stays with you

- **Taste.** The AI offers. You say which one is right, and you must look for yourself, in the running game and on a real phone.
- **Rights.** Check the licence of every model, font, sound and picture before you publish. The heroine of this game may be shown in it and may not be passed on. She is in this repository only because the person who made her said yes.
- **What goes out.** Publishing, spending and deleting wait for your word.
- **The story.** Nobody cares about a world without somebody in it.

**From your computer to the players.** Through the ISEKAI ZERO MCP the same AI can also create an app, upload the game and give you a preview: [how to connect it](28-test-and-release.md#or-let-your-ai-do-it-the-isekai-zero-mcp).

## Try it

- Copy the form of the scene contract above and fill it in for your own idea, in one page.
- Give it to your AI together with [chapter 3](03-make-your-first-land.md) and ask for the grey shapes first: no colours, no effects. Judge only the outline.
- Ask for five pictures: from the start, turned round, from above, from very close, and in grey. Say what is weakest. Repeat.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| Every scene looks like a different game | Each one got its own light and colours | Move the look into shared files first |
| Beautiful in the picture, poor when you play | It was judged from one chosen angle | Take pictures from where a player stands |
| Something you liked has disappeared | You did not say what must stay | Name it in the request. Compare with the picture before |
| It gets slower every day | Nobody measured | Print draw calls and triangles with every picture, and keep a budget |
| The same mistake comes back | The correction lived only in the conversation | Write it into the rules, with the reason |

**Next:** [30. Recipes and mistakes](30-recipes-and-mistakes.md)
