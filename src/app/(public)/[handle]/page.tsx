export default function PublicProfilePage({
  params,
}: {
  params: { handle: string };
}) {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold">@{params.handle}</h1>
      <p className="mt-4 text-muted-foreground">Public profile will be displayed here</p>
    </div>
  );
}
