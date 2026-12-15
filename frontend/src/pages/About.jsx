// About page: mission statement and community rules.
const rules = [
  ['Users must ensure their books are in ', 'readable condition', ' before listing.'],
  ['Exchanging pirated or illegal copies is ', 'strictly prohibited', '.'],
  ['Always communicate respectfully with other users.'],
  ['Books reserved for students are ', 'lent for up to 1 year', '.'],
];

export default function About() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-center text-4xl font-normal">Our Mission</h1>
      <p className="mt-6 text-xl font-light">
        BookSwap Hub is a platform designed for book lovers who wish to share knowledge and resources.
        Our goal is to make book exchange easier, cost-effective, and accessible to everyone. Whether you
        have a book you no longer need or you are searching for a specific one, our platform connects you
        with like-minded readers who are willing to exchange their books.
      </p>
      <p className="mt-4">
        We believe in <strong>knowledge-sharing, sustainability, and building a reading community</strong>.
        Instead of letting your books collect dust, exchange them with someone who will value them.
        BookSwap Hub makes sure every book finds a new home.
      </p>

      <h2 className="mt-16 text-center text-3xl font-normal">📜 Rules &amp; Regulations</h2>
      <ul className="mt-6 divide-y divide-ink/15 overflow-hidden rounded-lg border border-ink/15 bg-white">
        {rules.map(([start, bold, end]) => (
          <li key={start} className="px-4 py-2.5">
            ✅ {start}{bold && <strong>{bold}</strong>}{end}
          </li>
        ))}
      </ul>
    </section>
  );
}
