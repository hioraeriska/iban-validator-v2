# Fastest Bulk IBAN Checksum Validator in Node

![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/hioraeriska/iban-validator-v2/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/hioraeriska/iban-validator-v2/reward.svg)

A single-pass byte scanner in Node: native newline search per line, early
exit on lines already known invalid, exact-integer mod-97 accumulation with
the rotated head folded in arithmetically, and answers written into a
preallocated buffer. No string decoding, regex, or BigInt in the hot path.

Entry for the make.fun bounty: https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9
