---
title: Xin chào
description: Vì sao có trang này và tôi định viết gì ở đây.
date: 2026-12-23
tags: [meta]
draft: true
---

Đây là bài mẫu. Bài đang ở trạng thái nháp, nên chỉ hiện khi chạy `npm run dev`, không bao giờ hiện trên trang đã đăng.

Để đăng một bài, chép file này, sửa phần thông tin ở đầu file, viết nội dung bằng Markdown, rồi đặt `draft: false` (hoặc xóa dòng đó).

## Khối code

```ocaml
let rec length = function
  | [] -> 0
  | _ :: rest -> 1 + length rest
```

> Bản tiếng Anh của bài này nằm ở `src/content/blog/en/hello-world.md`. Cùng tên file nên hai bài được nối với nhau.
