import React, { useMemo } from "react";
import "./TreeView.css";

export default function TreeView({ node, tracePrefix = "", hotEdge = null }) {
  const { nodes, edges } = useMemo(() => {
    const n = [];
    const e = [];

    function traverse(curr, x, y, dx, dy, path, depth) {
      if (!curr) return;

      // Process left child (.)
      if (curr.left) {
        const nx = x - dx;
        const ny = y + dy;
        e.push({
          id: `e-${path}.`,
          x1: x,
          y1: y,
          x2: nx,
          y2: ny,
          path: `${path}.`,
          ch: ".",
        });
        traverse(curr.left, nx, ny, dx / 2, dy, `${path}.`, depth + 1);
      }

      // Process right child (-)
      if (curr.right) {
        const nx = x + dx;
        const ny = y + dy;
        e.push({
          id: `e-${path}-`,
          x1: x,
          y1: y,
          x2: nx,
          y2: ny,
          path: `${path}-`,
          ch: "-",
        });
        traverse(curr.right, nx, ny, dx / 2, dy, `${path}-`, depth + 1);
      }

      n.push({
        id: `n-${path || "root"}`,
        x,
        y,
        label: curr.value || "",
        path,
        depth,
      });
    }

    // SVG coordinate system: 1600x500
    // Root at (800, 40)
    // dx starts at 380 and halves each level
    traverse(node, 800, 40, 380, 80, "", 0);
    return { nodes: n, edges: e };
  }, [node]);

  if (!node) return <div className="tree-empty">No data</div>;

  return (
    <div className="svg-tree-container">
      <svg viewBox="0 0 1600 500" className="morse-svg" preserveAspectRatio="xMidYMin meet">
        <g className="edges">
          {edges.map((edge) => {
            const isHot =
              hotEdge &&
              hotEdge.from === edge.path.slice(0, -1) &&
              hotEdge.ch === edge.ch;
            const isTrail = tracePrefix.startsWith(edge.path);
            
            let edgeClass = "tree-edge";
            if (isTrail) edgeClass += " edge-trail";
            if (isHot) edgeClass += " edge-hot";

            return (
              <g key={edge.id}>
                <line
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  className={edgeClass}
                />
                <text
                  x={(edge.x1 + edge.x2) / 2}
                  y={(edge.y1 + edge.y2) / 2 - 8}
                  className={`edge-label ${isHot ? "hot" : ""}`}
                >
                  {edge.ch}
                </text>
              </g>
            );
          })}
        </g>
        <g className="nodes">
          {nodes.map((n) => {
            const isCurrent = tracePrefix === n.path;
            const isTrail =
              tracePrefix.startsWith(n.path) && tracePrefix !== n.path;
            
            let nodeClass = "tree-node";
            if (isCurrent) nodeClass += " node-current";
            else if (isTrail) nodeClass += " node-trail";
            if (n.label) nodeClass += " node-has-letter";
            if (n.depth === 0) nodeClass += " node-root";

            return (
              <g
                key={n.id}
                transform={`translate(${n.x}, ${n.y})`}
                className={nodeClass}
              >
                <circle r={n.label ? 14 : 5} className="node-circle" />
                {n.label && (
                  <text y="4" className="node-text">
                    {n.label}
                  </text>
                )}
                {n.depth === 0 && !n.label && (
                  <text y="4" className="node-text root-text">
                    Start
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}