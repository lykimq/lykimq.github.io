---
title: Cài đặt OCaml và chạy chương trình đầu tiên
description: Cài opam, tạo một switch và chạy "Hello" trong utop.
date: 2026-12-23
tags: [ocaml]
draft: true
---

Đây là bài mẫu của series. Số `01-` ở đầu tên file quyết định thứ tự bài trong series.

```sh
opam init
opam install utop
utop
```

```ocaml
print_endline "Xin chào, OCaml!";;
```
