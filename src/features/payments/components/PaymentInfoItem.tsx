type PaymentInfoItemProps = {
  label: string;
  value: string | number | null | undefined;
};

export default function PaymentInfoItem({
  label,
  value,
}: PaymentInfoItemProps) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <p className="mt-1.5 break-words text-sm leading-6 text-zinc-300">
        {value}
      </p>
    </div>
  );
}
