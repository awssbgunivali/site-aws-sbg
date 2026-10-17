import { Fragment } from 'react';

/** Renderiza "\n" do dicionário como quebras de linha. */
const Lines = ({ text }: { text: string }) => (
  <>
    {text.split('\n').map((line, i) => (
      <Fragment key={i}>
        {i > 0 && <br />}
        {line}
      </Fragment>
    ))}
  </>
);

export default Lines;
