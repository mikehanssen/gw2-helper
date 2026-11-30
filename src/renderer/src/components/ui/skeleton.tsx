interface SkeletonProps {
  count: number
  height?: number
}

export function Skeleton({ count, height = 40 }: Readonly<SkeletonProps>) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="skeleton" style={{ height }} aria-hidden="true" />
      ))}
    </>
  )
}
