import { applyWhen, maxLength, required, schema } from '@angular/forms/signals';

// #region solution
interface Arrival {
  late: boolean;
  note: string;
}

export const arrivalRules = schema<Arrival>((path) => {
  maxLength(path.note, 200, { message: 'Keep it under 200 characters' });

  applyWhen(
    path,
    ({ value }) => value().late,
    (late) => {
      required(late.note, { message: 'Tell the host when you will arrive' });
    },
  );
});
// #endregion
