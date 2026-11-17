Intro text before any heading.

# Getting Started

Lantern answers questions about your documents.

## Install ##

Run the installer:

```sh
# this is a comment, not a heading
pnpm install

pnpm dev
```

## Configure

| Key       | Default                |
| --------- | ---------------------- |
| PORT      | 3000                   |
| REDIS_URL | redis://localhost:6379 |

~~~
# also not a heading
~~~

# Reference

### Deep heading without a level-2 parent

Lantern splits every document into sections and chunks. A chunk is a small piece of text that the search can find on its own. If a paragraph is longer than the limit, the parser must cut it, and the cut should not break a word or a sentence.

Setext Heading
==============

Text under the setext heading.

Second Setext
-------------

Text under the second setext heading.

---

The divider above is not a heading, because an empty line comes before it.

## Scripts in C#

This intro paragraph is long enough that the code block below will not fit in the same chunk with it.

````md
Code with a fence inside:
~~~
# still code, not a heading
~~~

And an empty line above.
````
