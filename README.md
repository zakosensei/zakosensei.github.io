# zakosensei.github.io

zako 老师的个人主页 — <https://zakosensei.github.io>

<<<<<<< HEAD
一个零依赖、无构建的静态页面：一个 HTML + 一份 CSS + 一份 JS，外加头像与赞赏码两张图。
四语言原地切换（简体中文 / 繁體中文 / 日本語 / English），首次访问跟随系统语言；
背景是会跟着指针起伏的字符场。

## 致谢

本站的设计语言与交互实现，来自 **ForJiang** 开源的 AL-1S 样式包
（[github.com/ForJiang](https://github.com/ForJiang)）。排版体系、字符场背景、
色块揭示与擦除动画、四语言切换的原始思路都出自这份作品，在此表示由衷的感谢。

原样式包以 GPL-3.0 发布；本站在其基础上按个人主页的需要做了裁剪与调整
（增删区块、统一字体、调整栅格），保留其设计风格与致谢。

## 设计说明

风格沿用 AL-1S 样式包：黑白极简 + 单一强调色 `#2563eb`，字号两极化（900 字重标题 / 300 字重正文），
圆角统一 8px，动效全部由 CSS keyframes + `.play` 类驱动。

- **字体统一**：全站只用一套系统无衬线栈，不再混用等宽体
- **语言识别**：按 `navigator.languages` → `navigator.language` → `Intl` 顺序识别系统语言，
  中文再分简繁；手动切换后记住选择，`?lang=ja` 之类可强制指定
- **动画节奏**：文字一进入视口就播，每块文字每次打开页面只播一次；切换语言只换文字、不重播
- **打赏**：左上角按钮点开弹层显示 `images/coffee.jpg`，Esc / 点遮罩 / 关闭按钮都能收起，
  打开时锁住页面滚动、焦点留在弹层内
- 尊重 `prefers-reduced-motion`，所有动画降级为直接呈现
- 没有脚本或没有 `IntersectionObserver` 时，3.5s 后由纯 CSS 兜底显现，防止内容永久隐形
- 触摸设备取消悬停位移，打印时去掉背景、动画与浮层
=======
## 致谢

本站的设计语言与交互实现，来自 **ForJiang** 开源的 AL-1S 样式包
（[github.com/ForJiang](https://github.com/ForJiang)），在此表示由衷的感谢。
>>>>>>> fbdfb2c8863aede95632d00b482931351559c665

## 许可

页面代码可自由取用。原样式包版权归 ForJiang 所有（GPL-3.0，© 2026）；
`MomoTalk` 相关版权归其作者；
《蔚蓝档案》相关角色与素材版权归 NEXON Games / Yostar 所有，本站为非商业个人主页。
