# alias

> [alias](/zh/config/engineer.html#alias) 是用来定义一些常用的git commit message。我们常常会遇到一些频繁性输出的 commit message。像修改文档错别字 `docs: fix typos`，我们可以定义一个像下面的配置:

```json
// .czrc
{
  "alias": {
    "fd": "docs: fix typos",
    "ur": "docs: update README",
    ":": "docs(blog): update posts"
  }
}
```

==提示== 这个配置的默认值正是 `fd`。你可以在任何项目中尝试运行 `npx czg :fd`

## 使用 `czg` CLI

```sh
czg :fd
git czg :fd
# 或者
czg --alias=fd
git czg --alias=fd
```

![demo-gif](https://user-images.githubusercontent.com/40693636/176847992-23cbc56c-5487-4679-a84a-b4fe38a32b34.gif) <!-- size=720x263 -->

## 使用 `commitizen` CLI

```sh
cz_alias=fd cz
```

![demo-gif](https://user-images.githubusercontent.com/40693636/176701915-3f57721a-a54b-4e23-8de6-4d205e01ef9f.gif) <!-- size=720x263 -->

::: warning
在 `commitizen < 4.3.1` 中，使用 `cz_alias=fd cz` 提交后可能出现进程未退出的问题（旧版 `cz-cli` 未在提交回调后主动退出）。升级至 `commitizen >= 4.3.1`（含 `v5`）或使用 `czg` 即可解决。
:::
