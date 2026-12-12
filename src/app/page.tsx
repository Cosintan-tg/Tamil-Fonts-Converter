import { pageMetadata } from '@/app/site-metadata';
import EncodingDirectory from '@/features/converter/components/encoding-directory';

export const metadata = {
  ...pageMetadata(
    '/',
    'Tamil Fonts Converter',
    'Convert Tamil text between Unicode and legacy encodings such as Bamini, or type Roman Tamil with the Thanglish converter.'
  ),
  title: { absolute: 'Tamil Fonts Converter' },
};

export default function HomePage() {
  return <EncodingDirectory />;
}
