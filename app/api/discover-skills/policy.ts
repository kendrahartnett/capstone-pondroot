// These rules are tuned to observed outputs. Extend them only with evaluation evidence.
// They catch some obvious overstatements; they do not prove semantic truth.
export function passesObviousClaimCheck(text: string, evidence: string) {
  const source = evidence.toLowerCase();
  if (
    /^\s*i worked in housekeeping[.!]?\s*$/i.test(evidence) &&
    /\b(?:clean|cleaning|room|maintenance|laundry|restock|suppl(?:y|ies))\b/i.test(text)
  )
    return false;
  const guarded =
    /\b(certified|certification|licensed|license|degree|diploma|ged|manager|supervisor|full.time|part.time|currently|completed|fluent|expert|advanced|certificado|certificación|licencia|gerente)\b/gi;
  if ([...text.matchAll(guarded)].some((match) => !source.includes(match[0].toLowerCase())))
    return false;
  for (const term of ['volunteer', 'employee', 'contractor', 'unpaid', 'paid']) {
    if (
      new RegExp('\\b' + term + '\\w*', 'i').test(text) &&
      !new RegExp('\\b' + term + '\\w*', 'i').test(evidence)
    )
      return false;
  }
  for (const term of ['certified', 'licensed', 'fluent', 'supervisor', 'manager']) {
    if (
      new RegExp('\\b' + term + '\\b', 'i').test(text) &&
      new RegExp('\\b(?:not|never) (?:\\w+ ){0,2}' + term + '\\b', 'i').test(evidence)
    )
      return false;
  }
  if (/\b(?:setup|set up)\b/i.test(text) && !/\b(?:setup|set up)\b/i.test(evidence)) return false;
  // These are concrete extensions observed in live outputs, not professional tone.
  const extensions: [RegExp, RegExp][] = [
    [/\binventory|tracking\b/i, /\binventory|track(?:ed|ing)?\b/i],
    [/\bdistribution\b/i, /\bdistribut(?:e|ed|ion|ing)\b/i],
    [/\bdaily\b/i, /\bdaily|every day\b/i],
    [/\bday-to-day\b/i, /\bday-to-day|daily|every day\b/i],
    [/\bregular(?:ly)?\b/i, /\bregular(?:ly)?\b/i],
    [/\btend(?:ed|ing)?\b/i, /\btend(?:ed|ing)?\b/i],
    [/\bother supplies\b/i, /\bother supplies\b/i],
    [/\bsafety basics\b/i, /\bsafety\b/i],
    [/\bongoing (?:learning|education)\b/i, /\bongoing\b/i],
    [/\bcontinu(?:ed|ing) education\b/i, /\bcontinu(?:ed|ing) education\b/i],
    [/\bheavy (?:items|bags|loads|objects)\b/i, /\bheavy\b/i],
    [
      /\b(?:look(?:ed|ing)? after|care(?:d|ing)? for) (?:a |the )?(?:neighbor'?s )?home\b/i,
      /\b(?:look(?:ed|ing)? after|care(?:d|ing)? for) (?:a |the )?(?:neighbor'?s )?home\b/i,
    ],
    [/\bhouse.?sitting\b/i, /\bhouse.?sitting\b/i],
    [/\byard maintenance\b/i, /\byard maintenance\b/i],
    [/\benjoys?\b/i, /\benjoys?\b/i],
    [/\bindependently|self-directed\b/i, /\bindependently|self-directed\b/i],
    [/\bconversational\b/i, /\bconversational\b/i],
    [/\borganizing\b/i, /\borganiz(?:e|ed|ing|ation)\b/i],
    [/\bkitchen\b/i, /\bkitchen\b/i],
    [
      /\b(?:bed preparation|prepar(?:e|ed|ing) beds?)\b/i,
      /\b(?:bed preparation|prepar(?:e|ed|ing) beds?)\b/i,
    ],
    [/\broutine\b/i, /\broutine\b/i],
    [/\binventory-related\b/i, /\binventory\b/i],
  ];
  if (extensions.some(([claim, sourceTerm]) => claim.test(text) && !sourceTerm.test(evidence)))
    return false;
  // Language follows explicit request language; translation is not itself fabrication.
  return (text.match(/\d+(?:[.,]\d+)?%?/g) ?? []).every((number) => source.includes(number));
}

export function isAnchoredSuggestion(text: string, quote: string, source: string) {
  return source.includes(quote) && passesObviousClaimCheck(text, quote);
}
