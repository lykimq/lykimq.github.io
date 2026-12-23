---
title: Install OCaml and run your first program
description: Install opam, create a switch and run "Hello" in utop.
date: 2026-12-23
tags: [ocaml]
draft: true
---

This is the sample part of the series. The `01-` at the start of the file name sets the order of the parts in the series.

```sh
opam init
opam install utop
utop
```

```ocaml
print_endline "Hello, OCaml!";;
```
