from pathlib import Path

src = Path("/workspace/commons-clarity/dash-mock/dash-tables-mock.tsx").read_text()
# Drop kit imports
lines = []
for line in src.splitlines(True):
    if line.startswith("import "):
        continue
    lines.append(line)
body = "".join(lines).replace("export default function App()", "function App()", 1)

shim = r'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>COBI dashboard tables: students first (mock)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Source+Sans+3:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet" />
  <style>
    html, body { margin: 0; padding: 0; background: #F4F2ED; }
    button { font-family: inherit; }
  </style>
  <script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.development.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone@7.26.7/babel.min.js"></script>
</head>
<body>
  <div id="root"></div>
  <script>Babel.registerPreset("tsx",{presets:[[Babel.availablePresets["typescript"],{allExtensions:true,isTSX:true}]]});</script>
  <script type="text/babel" data-presets="tsx,react">

/* Standalone shims for grok/canvas. The canvas source is in dash-tables-mock.tsx. */
const { useState, useRef, useEffect, useLayoutEffect } = React;
type CSSProperties = React.CSSProperties;
type ReactNode = React.ReactNode;
type ChangeEvent<T = Element> = React.ChangeEvent<T>;
type PointerEvent<T = Element> = React.PointerEvent<T>;
type SyntheticEvent<T = Element> = React.SyntheticEvent<T>;
type KeyboardEvent<T = Element> = React.KeyboardEvent<T>;

function useGrokTheme() {
  return {
    kind: "light" as const,
    font: {
      family: "'Source Sans 3', Arial, sans-serif",
      mono: "ui-monospace, monospace",
      body1: { fontSize: "13px", lineHeight: "1.45" },
      heading1: { fontSize: "32px", lineHeight: "1.2" },
      heading2: { fontSize: "13px", lineHeight: "1.45" },
      heading3: { fontSize: "13px", lineHeight: "1.45" },
      label: { fontSize: "13px", lineHeight: "1.45" },
      table: { fontSize: "13px", lineHeight: "1.45" },
    },
    weight: { regular: 400, medium: 700, semibold: 700 },
    text: { primary: "#1C1C1A", secondary: "#5C5C55", tertiary: "#8A8A82", accent: "#0047AB", onColor: "#FFFFFF", success: "#2C601A", danger: "#920000" },
    bg: { base: "#FFFFFF", subtle: "#F4F2ED", elevated: "#FFFFFF" },
    border: { subtle: "rgba(28,28,26,0.10)", default: "rgba(28,28,26,0.16)", strong: "rgba(28,28,26,0.28)" },
    dataviz: { categorical: ["#0047AB", "#C9A43E", "#2A6F97"] },
    radius: { sm: 4, md: 8, lg: 12 },
  };
}

function Page(props: { title?: string; summary?: string; width?: string; children?: React.ReactNode }) {
  const wide = props.width === "full" || props.width === "wide";
  return (
    <div style={{ fontFamily: "'Source Sans 3', Arial, sans-serif", color: "#3A3A36", background: "#F4F2ED", minHeight: "100vh", padding: wide ? "16px 20px 40px" : "16px 20px 40px", fontSize: 13, lineHeight: 1.45 }}>
      {props.title ? <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 32, fontWeight: 700, color: "#1C1C1A", margin: "0 0 8px" }}>{props.title}</h1> : null}
      {props.summary ? <p style={{ fontSize: 13, lineHeight: 1.5, margin: "0 0 20px", maxWidth: wide ? "none" : 800 }}>{props.summary}</p> : null}
      {props.children}
    </div>
  );
}
function Section(props: { heading?: string; id?: string; children?: React.ReactNode }) {
  return (
    <section id={props.id} style={{ marginTop: 24 }}>
      {props.heading ? <h2 style={{ fontFamily: "'Source Sans 3', Arial, sans-serif", fontSize: 13, fontWeight: 700, color: "#1C1C1A", margin: "0 0 12px" }}>{props.heading}</h2> : null}
      {props.children}
    </section>
  );
}

'''

out = Path("/workspace/commons-clarity/dash-mock/dash-tables-mock.html")
out.write_text(shim + "\n" + body + '\nReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));\n  </script>\n</body>\n</html>\n')
print("wrote", out, "bytes", out.stat().st_size)
