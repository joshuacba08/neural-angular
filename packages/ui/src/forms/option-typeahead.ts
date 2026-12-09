export type OptionTypeaheadEvent = Partial<
  Pick<
    KeyboardEvent,
    'key' | 'ctrlKey' | 'altKey' | 'metaKey' | 'isComposing' | 'timeStamp'
  >
>;

export class OptionTypeahead {
  private prefix = '';
  private lastTypedAt = 0;

  reset(): void {
    this.prefix = '';
  }

  find<T>(
    event: OptionTypeaheadEvent,
    options: readonly T[],
    activeIndex: number,
    getLabel: (option: T) => string,
    isDisabled?: (option: T) => boolean,
  ): number {
    if (
      event.key?.length !== 1 ||
      event.key === ' ' ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.isComposing
    ) {
      return -1;
    }

    const key = event.key.toLocaleLowerCase();
    const timeStamp = event.timeStamp ?? 0;
    this.prefix =
      timeStamp - this.lastTypedAt < 500 && this.prefix !== key
        ? this.prefix + key
        : key;
    this.lastTypedAt = timeStamp;

    const start = Math.max(0, activeIndex + Number(this.prefix.length === 1));
    for (let offset = 0; offset < options.length; offset++) {
      const index = (start + offset) % options.length;
      const option = options[index];
      if (
        !isDisabled?.(option) &&
        String(getLabel(option)).toLocaleLowerCase().startsWith(this.prefix)
      ) {
        return index;
      }
    }
    return -1;
  }
}
