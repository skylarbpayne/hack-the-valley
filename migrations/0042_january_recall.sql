-- Keep the existing round key, roster, permissions and deadline.
UPDATE monthly_challenges SET
 title='The Recall', industry='Food safety',
 brief='A Bakersfield packer needs to recall a batch of carrots. Which stores should pull which products, and how many cases?',
 requirements='Trace any harvest batch through packing lots to shipments. Show cases by store and product, totals and supporting IDs. Check the public examples.',
 dataset='/challenges/recall/harvests.csv'
WHERE month='2027-01' AND round_slug='grapevine-2027';
