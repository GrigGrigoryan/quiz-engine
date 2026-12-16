import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

function optionsOf(args: ValidationArguments): unknown[] | undefined {
  const { options } = args.object as { options?: unknown };
  return Array.isArray(options) ? options : undefined;
}

@ValidatorConstraint({ name: 'isCorrectOptionIndex' })
export class IsCorrectOptionIndexConstraint implements ValidatorConstraintInterface {
  validate(index: unknown, args: ValidationArguments): boolean {
    const options = optionsOf(args);
    // Without an options array there is nothing to compare against; other validators report it.
    return !options || (typeof index === 'number' && index >= 0 && index < options.length);
  }

  defaultMessage(args: ValidationArguments): string {
    const count = optionsOf(args)?.length ?? 0;
    return `correctOptionIndex must be between 0 and ${count - 1} (you have ${count} options)`;
  }
}

export function IsCorrectOptionIndex(validationOptions?: ValidationOptions) {
  return (object: object, propertyName: string) => {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: IsCorrectOptionIndexConstraint,
    });
  };
}
