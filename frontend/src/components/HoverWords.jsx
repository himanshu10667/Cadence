import { Fragment } from "react";

export default function HoverWords({ text, accent = false }) {
  const words = text.split(" ");

  return words.map((word, index) => (
    <Fragment key={`${word}-${index}`}>
      <span className={`cad-word${accent ? " cad-accent-word" : ""}`}>
        {word}
      </span>
      {index < words.length - 1 ? " " : ""}
    </Fragment>
  ));
}
