import { Icon as IconifyIcon, addCollection } from '@iconify/react';
import iconData from '../lib/icon-data';

// Every icon the site uses ships in the bundle (scripts/build-icons.mjs), so icons draw on the first
// render, in the pre-rendered HTML too, instead of popping in after a request to the Iconify API.
for (const collection of iconData) addCollection(collection);

export const Icon = (props) => <IconifyIcon ssr {...props} />;

export default Icon;
