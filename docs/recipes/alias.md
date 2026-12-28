# alias

> [alias](/config/engineer.html#alias) is used to define some common git commit messages. We may encounter commit messages that are often output, such as `docs: fix typos`, if we define like:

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

==Tip== The options default value is `fd`. You try it in any project `npx czg :fd`

## `czg` CLI Usage

```sh
czg :fd
git czg :fd
# or
czg --alias=fd
git czg --alias=fd
```

![demo-gif](https://user-images.githubusercontent.com/40693636/176847992-23cbc56c-5487-4679-a84a-b4fe38a32b34.gif) <!-- size=720x263 -->

## `commitizen` CLI Usage

```sh
cz_alias=fd cz
# or
cz_alias=fd git cz
```

![demo-gif](https://user-images.githubusercontent.com/40693636/176701915-3f57721a-a54b-4e23-8de6-4d205e01ef9f.gif) <!-- size=720x263 -->

::: warning
On `commitizen < 4.3.1`, using `cz_alias=fd cz` may not exit the process after committing because older `cz-cli` versions did not exit on commit completion. Upgrade to `commitizen >= 4.3.1` (including `v5`) or use `czg`.
:::
