# lykimq.github.io

Mã nguồn trang cá nhân của Lý Kim Quyên, đăng tại https://lykimq.github.io. File này dành cho chính chủ trang (hoặc người giúp sửa trang): cách thêm bài viết, bài báo, dự án, cách chạy thử trên máy và cách đăng.

Trang làm bằng [Astro](https://astro.build) 5, song ngữ tiếng Anh (`/en/`) và tiếng Việt (`/vi/`). Toàn bộ nội dung nằm trong file YAML và Markdown, tách khỏi phần giao diện, nên sửa nội dung không cần đụng tới code.

## Chạy thử trên máy

Cần Node.js 20.3 trở lên.

```sh
npm install
npm run dev      # http://localhost:4321, tự tải lại khi sửa file, hiện cả bài nháp
npm run build    # kiểm tra kiểu, build ra dist/, kiểm tra link nội bộ
npm run preview  # xem bản build như khi đã đăng
```

`npm run build` báo lỗi nếu một mục trong file YAML thiếu bản tiếng Anh hoặc tiếng Việt, nếu ngày tháng sai định dạng, hoặc nếu trang nào trỏ tới một file không tồn tại (ví dụ một PDF bị đổi tên). GitHub cũng chạy đúng lệnh này trước khi đăng, nên lỗi sẽ chặn bản đăng chứ không lên trang.

## Nội dung nằm ở đâu

```text
src/data/
  experience.yaml    kinh nghiệm làm việc
  education.yaml     học vấn
  publications.yaml  bài báo, luận án, báo cáo thực tập
  talks.yaml         các buổi báo cáo, có link slide
  events.yaml        hội nghị, trường hè đã tham dự
  software.yaml      phần mềm nghiên cứu (KaSa, Rainbow, CoLoR)
  projects.yaml      dự án trên trang Projects
  series.yaml        danh sách các series hướng dẫn
src/content/
  blog/en/*.md       bài blog tiếng Anh
  blog/vi/*.md       bài blog tiếng Việt
  series/<id>/<en|vi>/NN-ten-bai.md   bài trong series hướng dẫn
src/i18n/ui.ts       chữ trên menu, nút, tiêu đề mục (EN và VI)
src/site.ts          tên, email, GitHub, LinkedIn, địa chỉ nơi làm việc
public/files/        file tải về: papers/, talks/, shared/
public/cv.pdf        CV (nút tải CV chỉ hiện khi có file này)
```

Mọi câu hiển thị trong file YAML đều có hai bản, viết như sau:

```yaml
desc:
  en: Sudoku game in OCaml with a GTK3 interface.
  vi: Trò chơi Sudoku bằng OCaml với giao diện GTK3.
```

Tên riêng, tên bài báo và tên hội nghị chỉ viết một lần, giữ nguyên ngôn ngữ gốc.

Ngày trong `experience.yaml` và `education.yaml` viết `YYYY` hoặc `YYYY-MM`; `end: null` nghĩa là đang làm. Thứ tự trong file không quan trọng: trang tự sắp theo ngày bắt đầu, mới nhất ở trên.

## Viết một bài blog

1. Tạo `src/content/blog/vi/ten-bai.md` (tên file thành đường dẫn: `/vi/blog/ten-bai/`).
2. Đầu file ghi thông tin bài, rồi viết nội dung bằng Markdown:

   ```markdown
   ---
   title: Tiêu đề bài
   description: Một câu tóm tắt, hiện trong danh sách bài và RSS.
   date: 2027-01-15
   tags: [ocaml, rocq]
   draft: true
   ---

   Nội dung bài...
   ```

3. Chạy `npm run dev` để xem. Khi xong, xóa dòng `draft: true` (bài nháp không bao giờ lên trang đã đăng).
4. Muốn có bản tiếng Anh thì tạo `src/content/blog/en/ten-bai.md` cùng tên file. Hai bản tự nối với nhau bằng nút "Read in Vietnamese" và "Đọc bản tiếng Anh". Bài chỉ có một ngôn ngữ vẫn đăng được.

Thẻ (`tags`) viết thường, nối bằng dấu gạch (`formal-methods`), vì mỗi thẻ thành một đường dẫn `/vi/blog/tags/<thẻ>/`.

Ảnh trong bài: đặt ở `public/files/shared/` rồi chèn `![Mô tả ảnh](/files/shared/anh.png)`.

## Viết một series hướng dẫn

1. Thêm series vào `src/data/series.yaml`: một `id` ngắn, `language` (ngôn ngữ lập trình, ví dụ `OCaml`), tên và mô tả hai thứ tiếng. Có sẵn series mẫu `ocaml-from-zero`.
2. Mỗi bài là một file `src/content/series/<id>/vi/NN-ten-bai.md`, cùng phần đầu file như bài blog. Số `NN` (`01`, `02`, ...) quyết định thứ tự đọc. Trang mục lục và nút bài trước, bài sau tự sinh ra.
3. Bản tiếng Anh dùng cùng tên file trong thư mục `en/`.

Series chỉ hiện trong trang Hướng dẫn khi có ít nhất một bài không phải nháp trong ngôn ngữ của trang đó (`/vi/` chỉ tính các bài trong `vi/`).

## Thêm bài báo, slide, file chia sẻ

1. Chép file PDF vào `public/files/papers/` (bài báo) hoặc `public/files/talks/` (slide). Đặt tên bắt đầu bằng năm, không dấu, không khoảng trắng: `2027-ten-bai.pdf`.
2. Thêm một mục vào `src/data/publications.yaml` hoặc `talks.yaml`, link tới `/files/papers/2027-ten-bai.pdf`.

Code hoặc tài liệu khác để chia sẻ thì đặt ở `public/files/shared/` và link tới chúng từ một bài blog. Một file trên GitHub Pages tối đa 100 MB; file lớn hơn nên để ở GitHub Releases hoặc Zenodo rồi link tới.

## Thêm hoặc sửa dự án

Thêm một mục vào `src/data/projects.yaml`. `kind` là `research`, `app`, `library` hoặc `learning` (dùng cho bộ lọc trên trang). `featured: true` đưa dự án lên trang chủ (nên giữ 4 dự án). Dự án riêng tư ghi `private: true` và bỏ `repo`: trang chỉ hiện mô tả.

## Đăng lên GitHub Pages

Repo phải tên đúng là `lykimq.github.io` thì trang mới ở địa chỉ gốc `https://lykimq.github.io`. Mỗi lần push lên nhánh `main`, workflow `.github/workflows/deploy.yml` build và đăng trang, mất khoảng 1-2 phút. Xem tiến trình ở tab Actions của repo.

Lần đầu tiên, trong Settings, mục Pages của repo, chọn Source là "GitHub Actions".
