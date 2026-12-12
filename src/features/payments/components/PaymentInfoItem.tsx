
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
    <dl className="min-w-0">
      <dt className="text-xs font-medium text-zinc-500">{label}</dt>
      <dd className="mt-1.5 min-w-0 break-words text-sm leading-6 tabular-nums text-zinc-300">
        {value}
      </dd>
    </dl>
  );
}
