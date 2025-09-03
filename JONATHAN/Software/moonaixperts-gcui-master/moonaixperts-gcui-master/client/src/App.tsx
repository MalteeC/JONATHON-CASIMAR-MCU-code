import { CurrentExperiment } from './CurrentExperiment';
import { PastExperiments } from './PastExperiments';
import { Stack, Tabs } from '@mantine/core';

function TabWrapper({ children }: { children: React.ReactNode }) {
  return <Stack p="var(--mantine-spacing-md)">{children}</Stack>;
}

export function App() {
  return (
    <Tabs defaultValue="current">
      <Tabs.List>
        <Tabs.Tab value="current">Current experiment</Tabs.Tab>
        <Tabs.Tab value="past">Past experiments</Tabs.Tab>
      </Tabs.List>

      <Tabs.Panel value="current">
        <TabWrapper>
          <CurrentExperiment />
        </TabWrapper>
      </Tabs.Panel>

      <Tabs.Panel value="past">
        <TabWrapper>
          <PastExperiments />
        </TabWrapper>
      </Tabs.Panel>
    </Tabs>
  );
}
