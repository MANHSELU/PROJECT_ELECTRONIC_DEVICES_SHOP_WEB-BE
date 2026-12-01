interface SignatureRowProps {
  leftTitle: string
  rightTitle: string
}

export default function SignatureRow({ leftTitle, rightTitle }: SignatureRowProps) {
  return (
    <div className="mt-10 grid grid-cols-2 gap-6 text-center text-sm">
      <div>
        <p className="font-semibold text-heading">{leftTitle}</p>
        <p className="text-xs italic text-muted">(Ký, ghi rõ họ tên)</p>
        <div className="h-20" />
      </div>
      <div>
        <p className="font-semibold text-heading">{rightTitle}</p>
        <p className="text-xs italic text-muted">(Ký, ghi rõ họ tên)</p>
        <div className="h-20" />
      </div>
    </div>
  )
}
