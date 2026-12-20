import { ImageResponse } from "next/og";
import { createElement } from "react";

export function iconResponse(size: number) {
  return new ImageResponse(
    createElement("div", {
      style: {
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: size * 0.22,
        background: "#b8e686",
        color: "#0c0f13",
        fontFamily: "Arial, sans-serif",
        fontSize: size * 0.62,
        fontWeight: 900,
      },
    }, "U"),
    { width: size, height: size },
  );
}
