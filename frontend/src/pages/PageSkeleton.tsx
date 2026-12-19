export function PageSkeleton(props: { title: string; subtitle: string }) {
  return (
    <div className="page-header">
      <div>
        <h1>{props.title}</h1>
        <p className="small">{props.subtitle}</p>
      </div>
    </div>
  );
}
