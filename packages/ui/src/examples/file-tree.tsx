"use client";

import { useState } from "react";
import { FileTree, type FileTreeNode } from "../index";

const nodes: FileTreeNode[] = [
  {
    name: "src",
    path: "src",
    folder: true,
    children: [
      {
        name: "index.ts",
        path: "src/index.ts",
        folder: false,
        children: [],
      },
      {
        name: "theme.css",
        path: "src/theme.css",
        folder: false,
        children: [],
      },
    ],
  },
  {
    name: "package.json",
    path: "package.json",
    folder: false,
    children: [],
  },
];

export const FileTreeExample = () => {
  const [current, setCurrent] = useState("src/index.ts");

  return (
    <div className="grid max-w-md gap-3 rounded-lg border p-4">
      <FileTree
        nodes={nodes}
        current={current}
        onSelect={setCurrent}
        onOpen={(node) => setCurrent(node.path)}
      />
      <div className="text-xs text-muted-foreground">Selected: {current}</div>
    </div>
  );
};
