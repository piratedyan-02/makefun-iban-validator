[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![Rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/piratedyan-02/makefun-iban-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![Reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/piratedyan-02/makefun-iban-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

# Fastest Bulk IBAN Checksum Validator in Node

Entry for the make.fun bounty [Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) by @piratedyan-02.

Node, no dependencies (`main.mjs`). One candidate IBAN per line: spaces are stripped, letters uppercased, and each line prints `<CC> VALID` or `<CC> INVALID` (`XX` when the line does not start with two ASCII letters). Valid means length 15–34, matching `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and passing the ISO 13616 mod-97 check. Harness mode reads `/input/<id>.in` and writes `/output/<id>.out`; otherwise stdin to stdout.

One pass over the raw bytes with no per-line string allocation: the normalized line lives in a fixed 34-byte scratch buffer and output is built in a growable byte buffer. Verified on the public sample, against an independent Python reference on 3,000 generated cases (valid IBANs, spaced/lowercase forms, mutations, junk), and on 200,000 valid IBANs in about 0.23 s locally.

```sh
node main.mjs < sample.txt
```
