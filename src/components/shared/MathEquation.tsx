import katex from 'katex';
import 'katex/dist/katex.min.css';

type MathEquationProps = {
  expression: string;
  label?: string;
  display?: boolean;
  className?: string;
};

/** Render trusted, application-authored TeX. Never pass untrusted user input as TeX. */
export function MathEquation({ expression, label, display = true, className = '' }: MathEquationProps) {
  const markup = katex.renderToString(expression, {
    displayMode: display,
    throwOnError: false,
    strict: 'warn',
    trust: false,
    output: 'htmlAndMathml'
  });

  return (
    <div className={`math-equation ${display ? 'is-display' : 'is-inline'} ${className}`} aria-label={label}>
      <span className="math-equation-content" dangerouslySetInnerHTML={{ __html: markup }} />
    </div>
  );
}
