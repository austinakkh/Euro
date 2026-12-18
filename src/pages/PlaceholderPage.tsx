type Props = {
  title: string;
};

export default function PlaceholderPage({ title }: Props) {
  return <div hidden aria-label={title} />;
}