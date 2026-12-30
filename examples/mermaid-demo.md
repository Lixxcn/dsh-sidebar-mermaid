# Mermaid 渲染示例

下面是一个简单的流程图：

```mermaid
flowchart LR
  A[打开 Markdown 文件] --> B{包含 mermaid 代码块?}
  B -- 是 --> C[渲染成图表]
  B -- 否 --> D[普通代码块]
  C --> E[在侧边栏查看]
```

一个时序图：

```mermaid
sequenceDiagram
  participant U as 用户
  participant D as DSH 侧边栏
  U->>D: 打开 demo.md
  D-->>U: 展示 mermaid 图表
```

普通代码块仍应正常显示：

```js
const answer = 42
console.log(answer)
```
