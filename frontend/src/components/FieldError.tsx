interface FieldErrorProps {
  text: string
}

export default function FieldError({ text }: FieldErrorProps) {
  if (text === '') {
    return null
  }
  return (
    <p role="alert" className="mt-1 text-xs text-danger">
      {text}
    </p>
  )
}
